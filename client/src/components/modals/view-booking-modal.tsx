import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { 
  User, 
  Phone, 
  Mail, 
  Calendar, 
  MapPin, 
  Bed, 
  CreditCard, 
  DollarSign,
  Copy,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format, getDaysInMonth, differenceInDays } from "date-fns";

interface ViewBookingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: any;
}

export function ViewBookingModal({ open, onOpenChange, booking }: ViewBookingModalProps) {
  const { toast } = useToast();

  if (!booking) return null;

  // Calculate prorated amounts
  const calculateProratedAmount = () => {
    const checkInDate = new Date(booking.checkInDate);
    const currentDate = new Date();
    const endOfMonth = new Date(checkInDate.getFullYear(), checkInDate.getMonth() + 1, 0);
    
    // For current month calculation
    const daysInMonth = getDaysInMonth(checkInDate);
    const daysFromCheckIn = daysInMonth - checkInDate.getDate() + 1;
    
    const monthlyRent = parseFloat(booking.monthlyRent);
    const proratedRent = (monthlyRent / daysInMonth) * daysFromCheckIn;
    
    return {
      monthlyRent,
      daysInMonth,
      daysFromCheckIn,
      proratedRent,
      checkInDate,
      endOfMonth
    };
  };

  const proratedData = calculateProratedAmount();
  
  // Calculate total amount due at check-in
  const totalAtCheckIn = proratedData.proratedRent + parseFloat(booking.securityDeposit) + parseFloat(booking.advanceAmount || 0);
  
  // Calculate amount paid (security deposit + advance)
  const totalPaid = parseFloat(booking.securityDeposit) + parseFloat(booking.advanceAmount || 0);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard",
      description: `${label} copied successfully`,
    });
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active': return 'default';
      case 'checkout_notice': return 'secondary';
      case 'checked_out': return 'outline';
      default: return 'secondary';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle2 className="w-3 h-3" />;
      case 'checkout_notice': return <AlertCircle className="w-3 h-3" />;
      case 'checked_out': return <CheckCircle2 className="w-3 h-3" />;
      default: return <AlertCircle className="w-3 h-3" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-xl">
            <User className="h-6 w-6" />
            Booking Details - {booking.guestName}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Guest Information */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="h-4 w-4" />
                Guest Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Full Name</p>
                  <p className="font-medium text-sm">{booking.guestName}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(booking.guestName, "Guest name")}
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Phone className="h-3 w-3 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Phone</p>
                    <p className="font-medium text-sm">{booking.guestPhone}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(booking.guestPhone, "Phone number")}
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </div>

              {booking.guestEmail && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Mail className="h-3 w-3 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Email</p>
                      <p className="font-medium text-sm">{booking.guestEmail}</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(booking.guestEmail, "Email")}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              )}

              {booking.guestDOB && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-3 w-3 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Date of Birth</p>
                    <p className="font-medium text-sm">{format(new Date(booking.guestDOB), 'dd MMM yyyy')}</p>
                  </div>
                </div>
              )}

              {booking.guestProfession && (
                <div>
                  <p className="text-xs text-muted-foreground">Profession</p>
                  <p className="font-medium text-sm">{booking.guestProfession}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Property & Room Information */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Property & Room Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-xs text-muted-foreground">Property</p>
                <p className="font-medium text-sm">{booking.propertyName}</p>
                <p className="text-xs text-gray-500">{booking.propertyAddress}</p>
              </div>

              <div className="flex items-center gap-2">
                <Bed className="h-3 w-3 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Room & Bed</p>
                  <p className="font-medium text-sm">
                    Room {booking.roomNumber} - Bed {booking.bedNumber}
                  </p>
                  <p className="text-xs text-gray-500 capitalize">{booking.roomType} occupancy</p>
                </div>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Booking Status</p>
                <Badge 
                  variant={getStatusBadgeVariant(booking.status)}
                  className="flex items-center gap-1 w-fit mt-1"
                >
                  {getStatusIcon(booking.status)}
                  {booking.status.replace('_', ' ')}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Financial Information - Combined with Timeline */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Financial & Timeline Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Financial Section */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-3 w-3 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Monthly Rent</p>
                    <p className="font-medium text-base">₹{parseFloat(booking.monthlyRent).toLocaleString()}</p>
                  </div>
                </div>

                {booking.dayRent && parseFloat(booking.dayRent) > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="w-3"></div>
                    <div>
                      <p className="text-xs text-muted-foreground">Day Rent</p>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm">₹{parseFloat(booking.dayRent).toLocaleString()}</p>
                        {booking.isDayRentBooking && (
                          <Badge variant="secondary" className="text-xs px-1 py-0">Day Rent Booking</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <div className="w-3"></div>
                  <div>
                    <p className="text-xs text-muted-foreground">Security Deposit</p>
                    <p className="font-medium text-sm">₹{parseFloat(booking.securityDeposit).toLocaleString()}</p>
                  </div>
                </div>

                {booking.advanceAmount && parseFloat(booking.advanceAmount) > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="w-3"></div>
                    <div>
                      <p className="text-xs text-muted-foreground">Advance Amount</p>
                      <p className="font-medium text-sm">₹{parseFloat(booking.advanceAmount).toLocaleString()}</p>
                    </div>
                  </div>
                )}
              </div>

              <Separator />

              {/* Prorated Calculation Section */}
              <div className="space-y-2 bg-blue-50 dark:bg-blue-950 p-3 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <p className="text-xs font-medium text-blue-700 dark:text-blue-300">
                    Prorated Rent Calculation
                  </p>
                </div>
                <div className="text-xs text-blue-600 dark:text-blue-400 space-y-1">
                  <p>
                    {proratedData.daysFromCheckIn} days from {format(proratedData.checkInDate, 'dd/MM')} to {format(proratedData.endOfMonth, 'dd/MM')}
                  </p>
                  <p className="font-medium">
                    ₹{proratedData.proratedRent.toLocaleString('en-IN', { maximumFractionDigits: 0 })} 
                    <span className="text-gray-500"> (₹{proratedData.monthlyRent.toLocaleString()} ÷ {proratedData.daysInMonth} × {proratedData.daysFromCheckIn})</span>
                  </p>
                </div>
              </div>

              {/* Total Amount Summary */}
              <div className="space-y-2 bg-green-50 dark:bg-green-950 p-3 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <p className="text-xs font-medium text-green-700 dark:text-green-300">
                    Total Amount Summary
                  </p>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-green-600 dark:text-green-400">Prorated Rent:</span>
                    <span className="font-medium">₹{proratedData.proratedRent.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-600 dark:text-green-400">Security Deposit:</span>
                    <span className="font-medium">₹{parseFloat(booking.securityDeposit).toLocaleString()}</span>
                  </div>
                  {booking.advanceAmount && parseFloat(booking.advanceAmount) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-green-600 dark:text-green-400">Advance Amount:</span>
                      <span className="font-medium">₹{parseFloat(booking.advanceAmount).toLocaleString()}</span>
                    </div>
                  )}
                  <Separator className="my-1" />
                  <div className="flex justify-between text-sm font-bold">
                    <span className="text-green-700 dark:text-green-300">Total Due at Check-in:</span>
                    <span className="text-green-700 dark:text-green-300">₹{totalAtCheckIn.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-blue-600 dark:text-blue-400">Amount Paid:</span>
                    <span className="font-medium text-blue-600 dark:text-blue-400">₹{totalPaid.toLocaleString()}</span>
                  </div>
                  {totalAtCheckIn - totalPaid > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-red-600 dark:text-red-400">Balance Due:</span>
                      <span className="font-medium text-red-600 dark:text-red-400">₹{(totalAtCheckIn - totalPaid).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                    </div>
                  )}
                </div>
              </div>

              <Separator />

              {/* Timeline Section */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-3 w-3 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Check-in Date</p>
                    <p className="font-medium text-sm">{format(new Date(booking.checkInDate), 'dd MMM yyyy')}</p>
                  </div>
                </div>

                {booking.checkOutDate && (
                  <div className="flex items-center gap-2">
                    <div className="w-3"></div>
                    <div>
                      <p className="text-xs text-muted-foreground">Check-out Date</p>
                      <p className="font-medium text-sm">{format(new Date(booking.checkOutDate), 'dd MMM yyyy')}</p>
                    </div>
                  </div>
                )}

                {booking.noticeDate && (
                  <div className="flex items-center gap-2">
                    <div className="w-3"></div>
                    <div>
                      <p className="text-xs text-muted-foreground">Notice Given Date</p>
                      <p className="font-medium text-sm">{format(new Date(booking.noticeDate), 'dd MMM yyyy')}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <div className="w-3"></div>
                  <div>
                    <p className="text-xs text-muted-foreground">Created On</p>
                    <p className="font-medium text-sm">{format(new Date(booking.createdAt), 'dd MMM yyyy HH:mm')}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Contact Information & Additional Information - Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
          {/* Contact Information */}
          {(booking.emergencyContactName || booking.alternateContactName) && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  Emergency & Alternate Contacts
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {booking.emergencyContactName && (
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Emergency Contact Name</p>
                      <p className="font-medium text-sm">{booking.emergencyContactName}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Emergency Contact Phone</p>
                      <p className="font-medium text-sm">{booking.emergencyContactPhone}</p>
                    </div>
                  </div>
                )}

                {booking.alternateContactName && (
                  <div className="space-y-2">
                    {booking.emergencyContactName && <Separator />}
                    <div>
                      <p className="text-xs text-muted-foreground">Alternate Contact Name</p>
                      <p className="font-medium text-sm">{booking.alternateContactName}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Alternate Contact Phone</p>
                      <p className="font-medium text-sm">{booking.alternateContactPhone}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Additional Information */}
          {(booking.guestAddress || booking.permanentAddress || booking.vehicleRegistration || booking.idProofNumber) && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Additional Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {booking.guestAddress && (
                  <div>
                    <p className="text-xs text-muted-foreground">Current Address</p>
                    <p className="font-medium text-sm">{booking.guestAddress}</p>
                  </div>
                )}

                {booking.permanentAddress && (
                  <div>
                    <p className="text-xs text-muted-foreground">Permanent Address</p>
                    <p className="font-medium text-sm">{booking.permanentAddress}</p>
                  </div>
                )}

                {booking.vehicleRegistration && (
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Vehicle Type</p>
                      <p className="font-medium text-sm capitalize">{booking.vehicleType || 'Not specified'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Vehicle Registration</p>
                      <p className="font-medium text-sm">{booking.vehicleRegistration}</p>
                    </div>
                  </div>
                )}

                {booking.idProofNumber && (
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-muted-foreground">ID Proof Type</p>
                      <p className="font-medium text-sm">{booking.idProofType}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">ID Proof Number</p>
                      <p className="font-medium text-sm">{booking.idProofNumber}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}