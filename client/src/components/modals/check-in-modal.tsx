import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertBookingSchema, type InsertBooking } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

interface CheckInModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CheckInModal({ open, onOpenChange }: CheckInModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("");
  const [selectedRoomId, setSelectedRoomId] = useState<string>("");
  const [selectedLeadId, setSelectedLeadId] = useState<string>("");

  const { data: properties = [] } = useQuery<any[]>({
    queryKey: ['/api/properties'],
    enabled: open,
  });

  const { data: leads = [] } = useQuery<any[]>({
    queryKey: ['/api/leads'],
    enabled: open,
  });

  const { data: availableRooms = [] } = useQuery<any[]>({
    queryKey: ['/api/rooms/vacant', selectedPropertyId],
    queryFn: () => fetch(`/api/rooms/vacant${selectedPropertyId ? `?propertyId=${selectedPropertyId}` : ''}`).then(res => res.json()),
    enabled: !!selectedPropertyId,
  });

  const { data: availableBeds = [] } = useQuery<any[]>({
    queryKey: ['/api/beds/available', selectedRoomId],
    enabled: !!selectedRoomId,
  });

  const form = useForm<InsertBooking>({
    resolver: zodResolver(insertBookingSchema),
    defaultValues: {
      leadId: "",
      guestName: "",
      guestPhone: "",
      guestEmail: "",
      guestDOB: "",
      guestProfession: "",
      guestAddress: "",
      permanentAddress: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
      alternateContactName: "",
      alternateContactPhone: "",
      vehicleType: "",
      vehicleRegistration: "",
      idProofType: "",
      idProofNumber: "",
      checkInDate: new Date().toISOString().split('T')[0],
      checkOutDate: "",
      monthlyRent: "0",
      dayRent: "0",
      isDayRentBooking: false,
      securityDeposit: "0",
      advanceAmount: "0",
      propertyId: "",
      roomId: "",
      bedId: "",
    },
  });

  const createBookingMutation = useMutation({
    mutationFn: async (data: InsertBooking) => {
      const response = await apiRequest("POST", "/api/bookings", data);
      
      // If this booking is linked to a lead, update the lead status to "converted"
      if (data.leadId && data.leadId.trim() !== "") {
        await apiRequest("PUT", `/api/leads/${data.leadId}`, {
          status: "converted"
        });
      }
      
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bookings'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/leads'] });
      toast({
        title: "Success",
        description: selectedLeadId && selectedLeadId !== "manual" ? "Lead converted and guest checked in successfully!" : "Guest checked in successfully",
      });
      onOpenChange(false);
      form.reset();
      setSelectedPropertyId("");
      setSelectedRoomId("");
      setSelectedLeadId("");
    },
    onError: (error: Error) => {
      console.error("Booking creation error:", error);
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to check in guest",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertBooking) => {
    // Validate checkout date for day rent bookings
    if (data.isDayRentBooking && !data.checkOutDate) {
      toast({
        title: "Validation Error",
        description: "Checkout date is required for day rent bookings",
        variant: "destructive",
      });
      return;
    }
    
    // Ensure checkout date is after check-in date for day rent bookings
    if (data.isDayRentBooking && data.checkInDate && data.checkOutDate) {
      const checkIn = new Date(data.checkInDate);
      const checkOut = new Date(data.checkOutDate);
      if (checkOut <= checkIn) {
        toast({
          title: "Validation Error",
          description: "Checkout date must be after check-in date",
          variant: "destructive",
        });
        return;
      }
    }

    // Clean up data - handle null/empty values properly
    const cleanedData = {
      ...data,
      leadId: data.leadId && data.leadId.trim() !== "" ? data.leadId : null,
      vehicleType: data.vehicleType && data.vehicleType.trim() !== "" && data.vehicleType !== " " ? data.vehicleType : null,
      vehicleRegistration: data.vehicleRegistration && data.vehicleRegistration.trim() !== "" ? data.vehicleRegistration : null
    };
    console.log("Form submission data:", cleanedData);
    createBookingMutation.mutate(cleanedData);
  };

  const handleLeadChange = (leadId: string) => {
    setSelectedLeadId(leadId);
    form.setValue("leadId", leadId);
    
    if (leadId && leadId !== "manual") {
      const selectedLead = leads.find((lead: any) => lead.id === leadId);
      if (selectedLead) {
        // Auto-populate guest information from lead
        form.setValue("guestName", selectedLead.name || "");
        form.setValue("guestPhone", selectedLead.phone || "");
        form.setValue("guestEmail", selectedLead.email || "");
        form.setValue("guestDOB", selectedLead.dob || "");
        form.setValue("guestProfession", selectedLead.profession || "");
        
        // Set property if lead has one
        if (selectedLead.propertyId && selectedLead.propertyId !== "none") {
          setSelectedPropertyId(selectedLead.propertyId);
          form.setValue("propertyId", selectedLead.propertyId);
          form.setValue("roomId", ""); // Reset room selection
        }
        
        toast({
          title: "Lead Selected",
          description: `Information auto-filled from lead: ${selectedLead.name}`,
        });
      }
    } else if (leadId === "manual") {
      // Manual entry - clear lead-related fields
      form.setValue("leadId", "");
    }
  };

  const handlePropertyChange = (propertyId: string) => {
    setSelectedPropertyId(propertyId);
    form.setValue("propertyId", propertyId);
    form.setValue("roomId", ""); // Reset room selection
    form.setValue("bedId", ""); // Reset bed selection
    setSelectedRoomId(""); // Reset room state
  };

  const handleRoomChange = (roomId: string) => {
    setSelectedRoomId(roomId);
    form.setValue("roomId", roomId);
    form.setValue("bedId", ""); // Reset bed selection
    const selectedRoom = availableRooms.find((room: any) => room.id === roomId);
    if (selectedRoom) {
      form.setValue("monthlyRent", selectedRoom.monthlyRent);
      form.setValue("dayRent", selectedRoom.dayRent || "0");
      // Set security deposit based on booking type
      const isDayRent = form.watch("isDayRentBooking");
      form.setValue("securityDeposit", isDayRent ? "0" : selectedRoom.securityDeposit);
    }
  };

  const handleBedChange = async (bedId: string) => {
    form.setValue("bedId", bedId);
    
    // Validate bed availability before allowing selection
    try {
      const response = await fetch(`/api/beds/validate/${bedId}`);
      const validation = await response.json();
      
      if (!validation.available) {
        toast({
          title: "Bed Unavailable",
          description: validation.reason || "This bed is not available for booking",
          variant: "destructive",
        });
        form.setValue("bedId", ""); // Clear the selection
        return;
      }
      
      toast({
        title: "Bed Selected",
        description: `Bed ${validation.bed.bedNumber} is available for booking`,
      });
    } catch (error) {
      console.error("Error validating bed:", error);
      toast({
        title: "Validation Error",
        description: "Could not validate bed availability. Please try again.",
        variant: "destructive",
      });
      form.setValue("bedId", ""); // Clear the selection
    }
  };

  const monthlyRent = parseFloat(form.watch("monthlyRent") || "0");
  const dayRent = parseFloat(form.watch("dayRent") || "0");
  const isDayRentBooking = form.watch("isDayRentBooking");
  const securityDeposit = parseFloat(form.watch("securityDeposit") || "0");
  const checkInDate = form.watch("checkInDate");
  const checkOutDate = form.watch("checkOutDate");
  
  // Calculate number of days for day rent booking
  const calculateDays = () => {
    if (!isDayRentBooking || !checkInDate || !checkOutDate) return 1;
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays || 1; // Minimum 1 day
  };

  // Calculate prorated rent for monthly bookings based on check-in date
  const calculateProratedRent = () => {
    if (isDayRentBooking) {
      return dayRent * calculateDays();
    }
    
    if (!checkInDate) return monthlyRent;
    
    const checkInDateObj = new Date(checkInDate);
    const year = checkInDateObj.getFullYear();
    const month = checkInDateObj.getMonth();
    const checkInDay = checkInDateObj.getDate();
    
    // Get total days in the month
    const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
    
    // Calculate remaining days in the month (including check-in day)
    const remainingDays = lastDayOfMonth - checkInDay + 1;
    
    // Calculate prorated rent
    const proratedRent = (monthlyRent * remainingDays) / lastDayOfMonth;
    
    return Math.round(proratedRent * 100) / 100; // Round to 2 decimal places
  };
  
  const numberOfDays = calculateDays();
  const rentAmount = calculateProratedRent();
  const effectiveSecurityDeposit = isDayRentBooking ? 0 : securityDeposit;
  const totalAmount = rentAmount + effectiveSecurityDeposit;

  // Calculate prorated details for display
  const getProratedDetails = () => {
    if (isDayRentBooking) {
      return {
        isProrated: false,
        description: `Day Rent × ${numberOfDays} day${numberOfDays !== 1 ? 's' : ''}`,
        calculation: `₹${dayRent} × ${numberOfDays}`
      };
    }
    
    if (!checkInDate) return { isProrated: false, description: 'Monthly Rent', calculation: `₹${monthlyRent}` };
    
    const checkInDateObj = new Date(checkInDate);
    const year = checkInDateObj.getFullYear();
    const month = checkInDateObj.getMonth();
    const checkInDay = checkInDateObj.getDate();
    const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
    const remainingDays = lastDayOfMonth - checkInDay + 1;
    
    if (remainingDays === lastDayOfMonth) {
      return { isProrated: false, description: 'Full Monthly Rent', calculation: `₹${monthlyRent}` };
    }
    
    return {
      isProrated: true,
      description: `Prorated Rent (${remainingDays}/${lastDayOfMonth} days)`,
      calculation: `₹${monthlyRent} × ${remainingDays}/${lastDayOfMonth}`
    };
  };

  const proratedDetails = getProratedDetails();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[1200px] max-h-[95vh] overflow-y-auto" data-testid="modal-check-in">
        <DialogHeader>
          <DialogTitle>Guest Check-in</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Row 1: Lead Selection & Guest Basic Info */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Lead Selection */}
              <div className="space-y-3">
                <h3 className="text-lg font-medium">Lead Conversion (Optional)</h3>
                <FormField
                  control={form.control}
                  name="leadId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select from Existing Lead</FormLabel>
                      <Select onValueChange={handleLeadChange} value={selectedLeadId}>
                        <FormControl>
                          <SelectTrigger data-testid="select-lead">
                            <SelectValue placeholder="Choose existing lead or manual entry" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="manual">Manual Entry (No Lead)</SelectItem>
                          {leads
                            .filter((lead: any) => lead.status !== 'converted' && lead.status !== 'lost')
                            .map((lead: any) => (
                              <SelectItem key={lead.id} value={lead.id}>
                                {lead.name} - {lead.phone} ({lead.status})
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Room Assignment */}
              <div className="space-y-3">
                <h3 className="text-lg font-medium">Room Assignment</h3>
                <div className="grid grid-cols-3 gap-3">
                  <FormField
                    control={form.control}
                    name="propertyId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Property</FormLabel>
                        <Select onValueChange={handlePropertyChange} value={selectedPropertyId}>
                          <FormControl>
                            <SelectTrigger data-testid="select-property">
                              <SelectValue placeholder="Property" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {properties.map((property: any) => (
                              <SelectItem key={property.id} value={property.id}>
                                {property.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="roomId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Room</FormLabel>
                        <Select onValueChange={handleRoomChange} value={selectedRoomId}>
                          <FormControl>
                            <SelectTrigger data-testid="select-room">
                              <SelectValue placeholder="Room" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {availableRooms.map((room: any) => (
                              <SelectItem key={room.id} value={room.id}>
                                {room.roomNumber} ({room.availableBeds || (room.totalBeds - room.occupiedBeds)} available)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="bedId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bed</FormLabel>
                        <Select onValueChange={handleBedChange} value={field.value || ""} disabled={!selectedRoomId}>
                          <FormControl>
                            <SelectTrigger data-testid="select-bed">
                              <SelectValue placeholder="Bed" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {availableBeds.map((bed: any) => (
                              <SelectItem key={bed.id} value={bed.id}>
                                {bed.bedNumber}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Row 2: Guest Information */}
            <div className="space-y-3">
              <h3 className="text-lg font-medium">Guest Information</h3>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="guestName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Guest Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter guest name" {...field} data-testid="input-guest-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="guestPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <Input placeholder="+91 98765 43210" {...field} data-testid="input-guest-phone" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="guestEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email (Optional)</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="guest@example.com" {...field} value={field.value || ''} data-testid="input-guest-email" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="guestDOB"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date of Birth</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} value={field.value || ''} data-testid="input-guest-dob" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="guestProfession"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Profession</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ""}>
                        <FormControl>
                          <SelectTrigger data-testid="select-profession">
                            <SelectValue placeholder="Select profession" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="IT Professional">IT Professional</SelectItem>
                          <SelectItem value="Student">Student</SelectItem>
                          <SelectItem value="Doctor">Doctor</SelectItem>
                          <SelectItem value="Engineer">Engineer</SelectItem>
                          <SelectItem value="Teacher">Teacher</SelectItem>
                          <SelectItem value="Business Professional">Business Professional</SelectItem>
                          <SelectItem value="Healthcare Worker">Healthcare Worker</SelectItem>
                          <SelectItem value="Government Employee">Government Employee</SelectItem>
                          <SelectItem value="Self Employed">Self Employed</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="checkInDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Check-in Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-checkin-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {isDayRentBooking && (
                  <FormField
                    control={form.control}
                    name="checkOutDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Check-out Date *</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} value={field.value || ''} data-testid="input-checkout-date" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>
            </div>

            {/* Row 3: Address & Contact Information */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Address Information */}
              <div className="space-y-3">
                <h3 className="text-lg font-medium">Address Information</h3>
                <div className="space-y-3">
                  <FormField
                    control={form.control}
                    name="guestAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current Address</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter current address" {...field} value={field.value || ''} data-testid="input-guest-address" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="permanentAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Permanent Address</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter permanent address" {...field} value={field.value || ''} data-testid="input-permanent-address" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Contact Information */}
              <div className="space-y-3">
                <h3 className="text-lg font-medium">Contact Information</h3>
                <div className="grid grid-cols-1 gap-3">
                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="emergencyContactName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Emergency Contact</FormLabel>
                          <FormControl>
                            <Input placeholder="Emergency contact name" {...field} value={field.value || ''} data-testid="input-emergency-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="emergencyContactPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Emergency Phone</FormLabel>
                          <FormControl>
                            <Input placeholder="9876543210" {...field} value={field.value || ''} data-testid="input-emergency-phone" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="alternateContactName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Alternate Contact (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="Alternate contact name" {...field} value={field.value || ''} data-testid="input-alternate-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="alternateContactPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Alternate Phone</FormLabel>
                          <FormControl>
                            <Input placeholder="9876543210" {...field} value={field.value || ''} data-testid="input-alternate-phone" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Row 4: Vehicle & ID Information */}
            <div className="space-y-3">
              <h3 className="text-lg font-medium">Vehicle & Identity Verification</h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <FormField
                  control={form.control}
                  name="vehicleType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Vehicle Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ""}>
                        <FormControl>
                          <SelectTrigger data-testid="select-vehicle-type">
                            <SelectValue placeholder="Vehicle" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value=" ">No Vehicle</SelectItem>
                          <SelectItem value="Car">Car</SelectItem>
                          <SelectItem value="Bike">Bike</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="vehicleRegistration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Vehicle Registration</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="TN 01 AB 1234" 
                          {...field} 
                          value={field.value || ''} 
                          data-testid="input-vehicle-registration"
                          disabled={!form.watch("vehicleType") || form.watch("vehicleType") === " "}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="idProofType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ID Proof Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-id-type">
                            <SelectValue placeholder="ID Type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="aadhaar">Aadhaar Card</SelectItem>
                          <SelectItem value="pan">PAN Card</SelectItem>
                          <SelectItem value="license">Driving License</SelectItem>
                          <SelectItem value="passport">Passport</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="idProofNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ID Proof Number</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter ID number" {...field} data-testid="input-id-number" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>



            <div className="border-t border-slate-200 pt-4">
              <h3 className="text-lg font-semibold text-slate-900 mb-3">Payment Details</h3>
              
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-end">
                {/* Day Rent Booking Checkbox */}
                <FormField
                  control={form.control}
                  name="isDayRentBooking"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={(checked) => {
                            field.onChange(checked);
                            // Update security deposit based on day rent booking status
                            if (checked) {
                              form.setValue("securityDeposit", "0");
                            } else {
                              // Restore original security deposit if room is selected
                              const selectedRoom = availableRooms.find((room: any) => room.id === selectedRoomId);
                              if (selectedRoom) {
                                form.setValue("securityDeposit", selectedRoom.securityDeposit);
                              }
                            }
                          }}
                          data-testid="checkbox-day-rent"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          Day Rent Booking
                        </FormLabel>
                        <p className="text-xs text-muted-foreground">
                          Daily billing
                        </p>
                      </div>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="monthlyRent"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Monthly Rent</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="8000" 
                          {...field} 
                          data-testid="input-monthly-rent"
                          readOnly
                          className={isDayRentBooking ? "opacity-50" : ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dayRent"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Day Rent</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="300" 
                          {...field} 
                          value={field.value || ''}
                          data-testid="input-day-rent"
                          readOnly
                          className={!isDayRentBooking ? "opacity-50" : ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="securityDeposit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Security Deposit</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder={isDayRentBooking ? "0 (Not required for day rent)" : "16000"} 
                          {...field} 
                          data-testid="input-security-deposit"
                          readOnly
                          className={isDayRentBooking ? "opacity-50" : ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="text-center">
                  <p className="text-sm text-muted-foreground mb-1">
                    {isDayRentBooking ? (
                      <>
                        Total (Day Rent × {numberOfDays} day{numberOfDays !== 1 ? 's' : ''})
                        <br />
                        <span className="text-xs">₹{dayRent} × {numberOfDays} (No security deposit)</span>
                      </>
                    ) : (
                      <>
                        Total ({proratedDetails.description} + Deposit)
                        <br />
                        <span className="text-xs">{proratedDetails.calculation} + ₹{effectiveSecurityDeposit}</span>
                      </>
                    )}
                  </p>
                  <p className="text-2xl font-bold text-primary">
                    ₹{totalAmount.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-6 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                data-testid="button-cancel-checkin"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createBookingMutation.isPending}
                data-testid="button-complete-checkin"
              >
                {createBookingMutation.isPending ? "Processing..." : "Complete Check-in"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
