import { useState } from "react";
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
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertPaymentSchema, type InsertPayment } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Search, FileText, User, IndianRupee } from "lucide-react";
import { z } from "zod";

interface PaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Schema for phone number search
const phoneSearchSchema = z.object({
  phone: z.string()
    .min(1, "Phone number is required")
    .regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9"),
});

export function PaymentModal({ open, onOpenChange }: PaymentModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchPhone, setSearchPhone] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);

  // Search form for phone number
  const searchForm = useForm({
    resolver: zodResolver(phoneSearchSchema),
    defaultValues: {
      phone: "",
    },
  });

  // Query to get invoices by phone number
  const { data: invoicesData = [], isLoading: invoicesLoading } = useQuery({
    queryKey: [`/api/invoices/by-phone/${searchPhone}`],
    enabled: !!searchPhone && searchPhone.length === 10,
  });

  const form = useForm<InsertPayment>({
    resolver: zodResolver(insertPaymentSchema),
    defaultValues: {
      bookingId: "",
      invoiceId: "",
      paymentType: "rent",
      amount: "",
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMonth: new Date().toISOString().slice(0, 7),
      paymentMethod: "cash",
      transactionId: "",
      notes: "",
    },
  });

  const createPaymentMutation = useMutation({
    mutationFn: async (data: InsertPayment) => {
      await apiRequest("POST", "/api/payments", data);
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
      setSearchPhone("");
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

  const handlePhoneSearch = (data: { phone: string }) => {
    setSearchPhone(data.phone);
  };

  const handleInvoiceSelect = (invoice: any) => {
    setSelectedInvoice(invoice);
    form.setValue("bookingId", invoice.bookingId);
    form.setValue("invoiceId", invoice.id);
    form.setValue("amount", invoice.totalAmount.toString());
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
    createPaymentMutation.mutate(data);
  };

  const resetForm = () => {
    form.reset();
    setSearchPhone("");
    setSelectedInvoice(null);
    searchForm.reset();
  };

  return (
    <Dialog open={open} onOpenChange={(open) => { if (!open) resetForm(); onOpenChange(open); }}>
      <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto" data-testid="modal-payment">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IndianRupee className="h-5 w-5" />
            Collect Payment
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Step 1: Phone Number Search */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              <h3 className="font-medium">1. Search Guest by Phone Number</h3>
            </div>
            
            <Form {...searchForm}>
              <form onSubmit={searchForm.handleSubmit(handlePhoneSearch)} className="flex gap-2">
                <FormField
                  control={searchForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input 
                          placeholder="Enter guest phone number (10 digits)" 
                          {...field}
                          data-testid="input-guest-phone"
                          maxLength={10}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" variant="outline" data-testid="button-search-guest">
                  <Search className="h-4 w-4 mr-1" />
                  Search
                </Button>
              </form>
            </Form>
          </div>

          {/* Step 2: Invoice Selection */}
          {searchPhone && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <h3 className="font-medium">2. Select Invoice to Pay</h3>
              </div>

              {invoicesLoading ? (
                <div className="text-center py-4">Loading invoices...</div>
              ) : invoicesData.length === 0 ? (
                <div className="text-center py-4 text-muted-foreground">
                  No pending invoices found for this phone number
                </div>
              ) : (
                <div className="grid gap-3">
                  {invoicesData.map((invoice: any) => (
                    <Card 
                      key={invoice.id} 
                      className={`cursor-pointer transition-colors ${
                        selectedInvoice?.id === invoice.id 
                          ? 'border-primary bg-primary/5' 
                          : 'hover:border-muted-foreground/50'
                      }`}
                      onClick={() => handleInvoiceSelect(invoice)}
                      data-testid={`card-invoice-${invoice.id}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4" />
                              <span className="font-medium">{invoice.customerName}</span>
                              <Badge variant={
                                invoice.status === 'draft' ? 'secondary' :
                                invoice.status === 'sent' ? 'outline' :
                                invoice.status === 'paid' ? 'default' : 'destructive'
                              }>
                                {invoice.status}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Invoice #{invoice.invoiceNumber} • {invoice.invoiceMonth}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Due: {new Date(invoice.dueDate).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-1">
                              <IndianRupee className="h-4 w-4" />
                              <span className="font-bold text-lg">
                                {parseFloat(invoice.totalAmount).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Payment Details */}
          {selectedInvoice && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4" />
                <h3 className="font-medium">3. Payment Details</h3>
              </div>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Amount (₹)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="0" 
                              {...field} 
                              data-testid="input-payment-amount"
                            />
                          </FormControl>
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

                  <div className="flex justify-end space-x-3 pt-6 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onOpenChange(false)}
                      data-testid="button-cancel-payment"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createPaymentMutation.isPending}
                      data-testid="button-save-payment"
                    >
                      {createPaymentMutation.isPending ? "Recording..." : "Record Payment"}
                    </Button>
                  </div>
                </form>
              </Form>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
