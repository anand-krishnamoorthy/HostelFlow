import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertPaymentSchema, type InsertPayment } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Search, FileText, User, IndianRupee, Calculator, Building2, Phone, UserSearch, PlusCircle, Calendar } from "lucide-react";
import { z } from "zod";

interface PaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Schema for comprehensive search
const searchSchema = z.object({
  searchTerm: z.string().min(1, "Please enter a search term"),
  searchType: z.enum(["phone", "name", "property"]),
  propertyId: z.string().optional(),
});

// Schema for manual invoice creation
const manualInvoiceSchema = z.object({
  bookingId: z.string().min(1, "Please select a guest"),
  month: z.string().min(1, "Please select a month"),
});

// Manual Invoice Creator Component
function ManualInvoiceCreator({ onInvoiceCreated }: { onInvoiceCreated: (invoice: any) => void }) {
  const { toast } = useToast();
  const [activeBookings, setActiveBookings] = useState<any[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  const manualForm = useForm({
    resolver: zodResolver(manualInvoiceSchema),
    defaultValues: {
      bookingId: "",
      month: "",
    },
  });

  // Fetch active bookings
  const { data: bookings = [] } = useQuery({
    queryKey: ['/api/bookings/active'],
    enabled: true,
  });

  const createManualInvoiceMutation = useMutation({
    mutationFn: async (data: { bookingId: string; month: string }) => {
      return await apiRequest('POST', '/api/invoices/manual', data);
    },
    onSuccess: (invoice: any) => {
      toast({
        title: "Manual Invoice Created",
        description: `Invoice created for ${invoice.customerName} (${invoice.invoiceMonth}). This guest is now excluded from automated month-end generation.`,
      });
      manualForm.reset();
      onInvoiceCreated(invoice);
    },
    onError: (error: any) => {
      const message = error.message || "Failed to create manual invoice";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsCreating(false);
    },
  });

  const onManualSubmit = (data: { bookingId: string; month: string }) => {
    setIsCreating(true);
    createManualInvoiceMutation.mutate(data);
  };

  // Generate month options (current month and next 12 months)
  const generateMonthOptions = () => {
    const months = [];
    const currentDate = new Date();
    
    for (let i = 0; i < 13; i++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() + i, 1);
      const monthValue = date.toISOString().slice(0, 7); // YYYY-MM format
      const monthLabel = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
      months.push({ value: monthValue, label: monthLabel });
    }
    
    return months;
  };

  return (
    <Form {...manualForm}>
      <form onSubmit={manualForm.handleSubmit(onManualSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Guest Selection */}
          <FormField
            control={manualForm.control}
            name="bookingId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Select Guest</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-manual-guest">
                      <SelectValue placeholder="Choose active guest" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {(bookings as any[]).map((booking: any) => (
                      <SelectItem key={booking.id} value={booking.id}>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4" />
                          <span>{booking.guestName}</span>
                          <span className="text-xs text-muted-foreground">
                            ({booking.propertyName} - Room {booking.roomNumber})
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Month Selection */}
          <FormField
            control={manualForm.control}
            name="month"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Invoice Month</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-manual-month">
                      <SelectValue placeholder="Choose month" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {generateMonthOptions().map((month) => (
                      <SelectItem key={month.value} value={month.value}>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          {month.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button 
          type="submit" 
          disabled={isCreating || !manualForm.watch("bookingId") || !manualForm.watch("month")}
          className="w-full"
          data-testid="button-create-manual-invoice"
        >
          {isCreating ? "Creating..." : "Create Manual Invoice"}
        </Button>
      </form>
    </Form>
  );
}

export function PaymentModal({ open, onOpenChange }: PaymentModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [isPartPayment, setIsPartPayment] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Search form for comprehensive search
  const searchForm = useForm({
    resolver: zodResolver(searchSchema),
    defaultValues: {
      searchTerm: "",
      searchType: "phone" as const,
      propertyId: "",
    },
  });

  // Get properties for property filter
  const { data: properties = [] } = useQuery({
    queryKey: ['/api/properties'],
    enabled: open,
  });

  // Search function
  const handleSearch = async (data: { searchTerm: string; searchType: string; propertyId?: string }) => {
    setIsSearching(true);
    try {
      let searchUrl = "";
      const { searchTerm, searchType, propertyId } = data;

      switch (searchType) {
        case "phone":
          if (!/^[6-9]\d{9}$/.test(searchTerm)) {
            toast({
              title: "Invalid Phone Number",
              description: "Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9",
              variant: "destructive",
            });
            setIsSearching(false);
            return;
          }
          searchUrl = `/api/invoices/by-phone/${searchTerm}`;
          break;
        case "name":
          searchUrl = `/api/invoices/by-name/${encodeURIComponent(searchTerm)}`;
          break;
        case "property":
          if (!propertyId) {
            toast({
              title: "Property Required",
              description: "Please select a property to search within",
              variant: "destructive",
            });
            setIsSearching(false);
            return;
          }
          searchUrl = `/api/invoices/by-property/${propertyId}?search=${encodeURIComponent(searchTerm)}`;
          break;
      }

      const response = await fetch(searchUrl);
      const results = await response.json();
      setSearchResults(results);
      
      if (results.length === 0) {
        toast({
          title: "No Results Found",
          description: `No pending invoices found for "${searchTerm}"`,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Search Failed",
        description: "Failed to search for invoices. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const form = useForm<InsertPayment>({
    resolver: zodResolver(insertPaymentSchema),
    defaultValues: {
      bookingId: "",
      invoiceId: "",
      paymentType: "rent",
      amount: "",
      isPartPayment: false,
      remainingAmount: "0",
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMonth: new Date().toISOString().slice(0, 7),
      paymentMethod: "cash",
      transactionId: "",
      notes: "",
    },
  });

  const createPaymentMutation = useMutation({
    mutationFn: async (data: InsertPayment) => {
      return await apiRequest("POST", "/api/payments", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/payments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/invoices'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      toast({
        title: "Success",
        description: "Payment recorded successfully",
      });
      onOpenChange(false);
      form.reset();
      setSearchResults([]);
      setSelectedInvoice(null);
    },
    onError: (error: Error) => {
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
        description: "Failed to record payment",
        variant: "destructive",
      });
    },
  });



  const handleInvoiceSelect = (invoice: any) => {
    setSelectedInvoice(invoice);
    form.setValue("bookingId", invoice.bookingId);
    form.setValue("invoiceId", invoice.id);
    // Use remaining amount if available, otherwise fall back to total amount
    const amountToDisplay = invoice.remainingAmount && parseFloat(invoice.remainingAmount) > 0 
      ? invoice.remainingAmount 
      : invoice.totalAmount.toString();
    form.setValue("amount", amountToDisplay);
    form.setValue("paymentType", "invoice_payment");
  };

  const onSubmit = (data: InsertPayment) => {
    if (!selectedInvoice) {
      toast({
        title: "Error",
        description: "Please select an invoice first",
        variant: "destructive",
      });
      return;
    }

    // Calculate remaining amount if this is a part payment
    const paymentAmount = parseFloat(data.amount) || 0;
    const totalAmount = parseFloat(selectedInvoice.totalAmount) || 0;
    const remainingAmount = isPartPayment ? Math.max(0, totalAmount - paymentAmount) : 0;

    const paymentData = {
      ...data,
      isPartPayment,
      remainingAmount: remainingAmount.toString(),
    };

    createPaymentMutation.mutate(paymentData);
  };

  const resetForm = () => {
    form.reset();
    setSearchResults([]);
    setSelectedInvoice(null);
    setIsPartPayment(false);
    searchForm.reset();
  };

  // Calculate remaining amount when payment amount changes
  const watchedAmount = form.watch("amount");
  const calculateRemainingAmount = () => {
    if (!selectedInvoice || !watchedAmount) return 0;
    const paymentAmount = parseFloat(watchedAmount) || 0;
    // Use current remaining amount or total amount if no previous payments
    const currentRemainingAmount = selectedInvoice.remainingAmount && parseFloat(selectedInvoice.remainingAmount) > 0 
      ? parseFloat(selectedInvoice.remainingAmount)
      : parseFloat(selectedInvoice.totalAmount);
    return Math.max(0, currentRemainingAmount - paymentAmount);
  };

  return (
    <Dialog open={open} onOpenChange={(open) => { if (!open) resetForm(); onOpenChange(open); }}>
      <DialogContent className="sm:max-w-[1000px] max-h-[90vh] overflow-y-auto" data-testid="modal-receipt">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IndianRupee className="h-5 w-5" />
            Collect Receipt
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Manual Invoice Creation Section */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-4">
            <div className="flex items-center gap-2">
              <PlusCircle className="h-4 w-4 text-green-600" />
              <h3 className="font-medium text-green-900">Create Manual Invoice</h3>
              <Badge variant="outline" className="text-green-600 border-green-300 text-xs">
                Excludes from month-end generation
              </Badge>
            </div>
            <p className="text-sm text-green-700">
              Create a manual invoice for a guest. This will exclude them from automated month-end invoice generation.
            </p>
            <ManualInvoiceCreator onInvoiceCreated={(invoice) => {
              setSearchResults([invoice]);
              setSelectedInvoice(invoice);
              handleInvoiceSelect(invoice);
            }} />
          </div>

          {/* Comprehensive Search Section */}
          <div className="bg-slate-50 rounded-lg p-4 space-y-4">
            <div className="flex items-center gap-2">
              <UserSearch className="h-4 w-4" />
              <h3 className="font-medium">Search Guest & Invoice</h3>
            </div>
            
            <Form {...searchForm}>
              <form onSubmit={searchForm.handleSubmit(handleSearch)} className="space-y-4">
                {/* Search Type Selection */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={searchForm.control}
                    name="searchType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Search By</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-search-type">
                              <SelectValue placeholder="Select search type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="phone">
                              <div className="flex items-center gap-2">
                                <Phone className="h-4 w-4" />
                                Phone Number
                              </div>
                            </SelectItem>
                            <SelectItem value="name">
                              <div className="flex items-center gap-2">
                                <User className="h-4 w-4" />
                                Guest Name
                              </div>
                            </SelectItem>
                            <SelectItem value="property">
                              <div className="flex items-center gap-2">
                                <Building2 className="h-4 w-4" />
                                Within Property
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Property Selection (shown when search type is property) */}
                  {(() => {
                    const searchType = searchForm.watch("searchType");
                    return searchType === "property";
                  })() && (
                    <FormField
                      control={searchForm.control}
                      name="propertyId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Property</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-property">
                                <SelectValue placeholder="Select property" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {(properties as any[]).map((property: any) => (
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
                  )}

                  {/* Search Term Input */}
                  <FormField
                    control={searchForm.control}
                    name="searchTerm"
                    render={({ field }) => (
                      <FormItem className={(() => {
                        const searchType = searchForm.watch("searchType");
                        return searchType === "property" ? "" : "md:col-span-2";
                      })()}>
                        <FormLabel>
                          {(() => {
                            const searchType = searchForm.watch("searchType");
                            if (searchType === "phone") return "Phone Number";
                            if (searchType === "name") return "Guest Name";
                            return "Search Term";
                          })()}
                        </FormLabel>
                        <div className="flex gap-2">
                          <FormControl>
                            <Input 
                              placeholder={
                                searchForm.watch("searchType") === "phone" ? "Enter 10-digit phone number" :
                                searchForm.watch("searchType") === "name" ? "Enter guest name" : 
                                "Enter search term"
                              }
                              {...field}
                              data-testid="input-search-term"
                              maxLength={searchForm.watch("searchType") === "phone" ? 10 : undefined}
                            />
                          </FormControl>
                          <Button 
                            type="submit" 
                            disabled={isSearching}
                            data-testid="button-search"
                          >
                            <Search className="h-4 w-4 mr-1" />
                            {isSearching ? "Searching..." : "Search"}
                          </Button>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </form>
            </Form>
          </div>

          {/* Search Results & Invoice Selection */}
          {searchResults.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <h3 className="font-medium">Search Results - Select Invoice</h3>
                <Badge variant="outline">{searchResults.length} invoice(s) found</Badge>
              </div>

              <div className="grid gap-3 max-h-60 overflow-y-auto">
                {searchResults.map((invoice: any) => (
                  <Card 
                    key={invoice.id} 
                    className={`cursor-pointer transition-colors ${
                      selectedInvoice?.id === invoice.id 
                        ? 'border-primary bg-primary/5 ring-2 ring-primary/20' 
                        : 'hover:border-muted-foreground/50 hover:bg-slate-50'
                    }`}
                    onClick={() => handleInvoiceSelect(invoice)}
                    data-testid={`card-invoice-${invoice.id}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <User className="h-4 w-4 flex-shrink-0" />
                            <span className="font-medium">{invoice.customerName}</span>
                            <Badge variant={
                              invoice.status === 'draft' ? 'secondary' :
                              invoice.status === 'sent' ? 'outline' :
                              invoice.status === 'paid' ? 'default' : 'destructive'
                            }>
                              {invoice.status}
                            </Badge>
                          </div>
                          <div className="text-sm text-muted-foreground space-y-1">
                            <p>Invoice #{invoice.invoiceNumber} • {invoice.invoiceMonth}</p>
                            <p>Due: {new Date(invoice.dueDate).toLocaleDateString()}</p>
                            {invoice.customerPhone && (
                              <p className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {invoice.customerPhone}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="space-y-1">
                            {/* Show remaining amount or full amount */}
                            <div className="flex items-center gap-1">
                              <IndianRupee className="h-4 w-4" />
                              <span className="font-bold text-lg">
                                ₹{invoice.remainingAmount && parseFloat(invoice.remainingAmount) > 0 
                                  ? parseFloat(invoice.remainingAmount).toLocaleString()
                                  : parseFloat(invoice.totalAmount).toLocaleString()}
                              </span>
                            </div>
                            
                            {/* Show payment status indicators */}
                            {invoice.totalPaid && parseFloat(invoice.totalPaid) > 0 && (
                              <div className="text-xs text-muted-foreground">
                                {invoice.isFullyPaid ? (
                                  <Badge variant="default" className="bg-green-100 text-green-800 text-xs">
                                    Paid ₹{parseFloat(invoice.totalAmount).toLocaleString()}
                                  </Badge>
                                ) : (
                                  <div className="space-y-1">
                                    <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 text-xs">
                                      Partial: ₹{parseFloat(invoice.totalPaid).toLocaleString()} paid
                                    </Badge>
                                    <div className="text-xs">
                                      <span className="font-medium">Remaining: ₹{parseFloat(invoice.remainingAmount || invoice.totalAmount).toLocaleString()}</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          
                          {selectedInvoice?.id === invoice.id && (
                            <div className="mt-2">
                              <Badge variant="default" className="bg-green-100 text-green-800">
                                Selected
                              </Badge>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Receipt Collection Form */}
          {selectedInvoice && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-4">
              <div className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-blue-600" />
                <h3 className="font-medium text-blue-900">Receipt Collection</h3>
                <Badge variant="outline" className="ml-auto text-blue-600 border-blue-300">
                  {selectedInvoice.customerName}
                </Badge>
              </div>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  {/* Part Payment Option */}
                  <div className="bg-slate-50 rounded-lg p-4 space-y-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="part-payment"
                        checked={isPartPayment}
                        onCheckedChange={(checked) => {
                          setIsPartPayment(!!checked);
                          if (!checked) {
                            // Reset amount to remaining amount when unchecking part payment
                            const amountToDisplay = selectedInvoice.remainingAmount && parseFloat(selectedInvoice.remainingAmount) > 0 
                              ? selectedInvoice.remainingAmount 
                              : selectedInvoice.totalAmount.toString();
                            form.setValue("amount", amountToDisplay);
                          }
                        }}
                        data-testid="checkbox-part-payment"
                      />
                      <label
                        htmlFor="part-payment"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                      >
                        This is a part payment (partial payment)
                      </label>
                    </div>

                    {isPartPayment && (
                      <div className="bg-blue-50 border border-blue-200 rounded p-3 space-y-2">
                        <div className="flex items-center gap-2 text-blue-800">
                          <Calculator className="h-4 w-4" />
                          <span className="text-sm font-medium">Part Payment Calculation</span>
                        </div>
                        <div className="text-sm text-blue-700 space-y-1">
                          <div className="flex justify-between">
                            <span>Original Invoice Amount:</span>
                            <span className="font-medium">₹{parseFloat(selectedInvoice.totalAmount).toLocaleString()}</span>
                          </div>
                          {selectedInvoice.totalPaid && parseFloat(selectedInvoice.totalPaid) > 0 && (
                            <div className="flex justify-between">
                              <span>Already Paid:</span>
                              <span className="font-medium text-green-600">₹{parseFloat(selectedInvoice.totalPaid).toLocaleString()}</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span>Current Due Amount:</span>
                            <span className="font-medium">₹{(selectedInvoice.remainingAmount && parseFloat(selectedInvoice.remainingAmount) > 0 
                              ? parseFloat(selectedInvoice.remainingAmount)
                              : parseFloat(selectedInvoice.totalAmount)).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Payment Amount:</span>
                            <span className="font-medium">₹{(parseFloat(watchedAmount) || 0).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between border-t border-blue-300 pt-1">
                            <span className="font-medium">Remaining After Payment:</span>
                            <span className="font-bold text-red-600">₹{calculateRemainingAmount().toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Amount (₹) *</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="0" 
                              step="0.01"
                              min="0.01"
                              max={selectedInvoice?.remainingAmount && parseFloat(selectedInvoice.remainingAmount) > 0 
                                ? selectedInvoice.remainingAmount 
                                : selectedInvoice?.totalAmount}
                              {...field} 
                              data-testid="input-payment-amount"
                            />
                          </FormControl>
                          <p className="text-xs text-muted-foreground">
                            {isPartPayment 
                              ? `Enter partial amount (max: ₹${(selectedInvoice.remainingAmount && parseFloat(selectedInvoice.remainingAmount) > 0 
                                  ? parseFloat(selectedInvoice.remainingAmount)
                                  : parseFloat(selectedInvoice.totalAmount)).toLocaleString()})`
                              : `Due amount: ₹${(selectedInvoice.remainingAmount && parseFloat(selectedInvoice.remainingAmount) > 0 
                                  ? parseFloat(selectedInvoice.remainingAmount)
                                  : parseFloat(selectedInvoice.totalAmount)).toLocaleString()}`
                            }
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="paymentDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} data-testid="input-payment-date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="paymentMethod"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment Method</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-payment-method">
                                <SelectValue placeholder="Select method" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="cash">Cash</SelectItem>
                              <SelectItem value="upi">UPI</SelectItem>
                              <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                              <SelectItem value="card">Card</SelectItem>
                              <SelectItem value="cheque">Cheque</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="transactionId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Transaction ID (Optional)</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="UPI ref / Transaction ID" 
                              {...field} 
                              value={field.value || ''}
                              data-testid="input-transaction-id"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes (Optional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Additional notes about the payment..." 
                            {...field} 
                            value={field.value || ''}
                            data-testid="textarea-payment-notes"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end space-x-3 pt-6 border-t border-blue-200">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onOpenChange(false)}
                      data-testid="button-cancel-receipt"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createPaymentMutation.isPending}
                      data-testid="button-save-receipt"
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {createPaymentMutation.isPending ? "Recording..." : "Record Receipt"}
                    </Button>
                  </div>
                </form>
              </Form>
            </div>
          )}

          {/* Instructions when no invoice is selected */}
          {searchResults.length === 0 && !isSearching && (
            <div className="text-center py-8 text-muted-foreground">
              <UserSearch className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <h4 className="font-medium text-slate-900 mb-2">Search for Guest Invoice</h4>
              <p className="text-sm">
                Use the search above to find guest invoices by phone number, name, or within a specific property
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
