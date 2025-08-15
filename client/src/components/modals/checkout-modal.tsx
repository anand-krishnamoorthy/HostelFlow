import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, CreditCard, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

const checkoutSchema = z.object({
  actualCheckoutDate: z.string().min(1, "Checkout date is required"),
  refundReason: z.string().optional(),
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

interface CheckoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: any;
}

export function CheckoutModal({ open, onOpenChange, booking }: CheckoutModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [refundCalculation, setRefundCalculation] = useState<any>(null);

  const form = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      actualCheckoutDate: new Date().toISOString().split('T')[0],
      refundReason: "",
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: async (data: CheckoutFormData) => {
      if (!booking?.id) throw new Error('No booking selected');
      const response = await fetch(`/api/bookings/${booking.id}/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        throw new Error('Failed to process checkout');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/bookings'] });
      queryClient.invalidateQueries({ queryKey: ['/api/beds/detailed'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      setRefundCalculation(data.refundCalculation);
      toast({
        title: "Checkout Completed",
        description: `Guest checked out successfully. Refund amount: ₹${data.refundCalculation.finalRefund}`,
      });
      form.reset();
    },
    onError: (error: any) => {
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
        description: "Failed to process checkout",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CheckoutFormData) => {
    checkoutMutation.mutate(data);
  };

  const calculateDays = () => {
    if (!booking?.noticeDate) return null;
    const checkoutDate = new Date(form.watch('actualCheckoutDate'));
    const noticeDate = new Date(booking.noticeDate);
    return Math.floor((checkoutDate.getTime() - noticeDate.getTime()) / (1000 * 60 * 60 * 24));
  };

  const predictRefund = () => {
    if (!booking) return { refund: 0, deducted: false, reason: "No booking data", unservedDays: 0, rentCharge: 0 };
    
    const days = calculateDays();
    const deposit = parseFloat(booking.securityDeposit || '0');
    const monthlyRent = parseFloat(booking.monthlyRent || '0');
    
    if (!booking.noticeDate) {
      // No notice given - charge full 30 days rent
      const rentCharge = monthlyRent;
      return {
        refund: Math.max(0, deposit - rentCharge),
        deducted: true,
        unservedDays: 30,
        rentCharge: rentCharge,
        reason: "No notice given - 30 days rent deducted"
      };
    }
    
    if (days !== null && days < 30) {
      // Less than 30 days notice - charge rent for unserved days
      const unservedDays = 30 - days;
      const rentCharge = (monthlyRent / 30) * unservedDays;
      return {
        refund: Math.max(0, deposit - rentCharge),
        deducted: true,
        unservedDays: unservedDays,
        rentCharge: rentCharge,
        reason: `Only ${days} days notice - ${unservedDays} days rent deducted`
      };
    }
    
    return {
      refund: deposit,
      deducted: false,
      unservedDays: 0,
      rentCharge: 0,
      reason: "Full refund - 30+ days notice given"
    };
  };

  const prediction = predictRefund();

  if (!booking) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px]" data-testid="modal-checkout">
        <DialogHeader>
          <DialogTitle>Process Checkout - {booking?.guestName}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Booking Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <CalendarDays className="h-5 w-5" />
                Booking Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Guest:</span> {booking?.guestName}
                </div>
                <div>
                  <span className="font-medium">Phone:</span> {booking?.guestPhone}
                </div>
                <div>
                  <span className="font-medium">Check-in Date:</span> {booking?.checkInDate}
                </div>
                <div>
                  <span className="font-medium">Status:</span>{" "}
                  <Badge variant={booking?.status === 'checkout_notice' ? 'secondary' : 'default'}>
                    {booking?.status?.replace('_', ' ')}
                  </Badge>
                </div>
                <div>
                  <span className="font-medium">Security Deposit:</span> ₹{booking?.securityDeposit}
                </div>
                <div>
                  <span className="font-medium">Advance Amount:</span> ₹{booking?.advanceAmount || '0'}
                </div>
                {booking?.noticeDate && (
                  <div className="col-span-2">
                    <span className="font-medium">Notice Date:</span> {booking.noticeDate}
                    {calculateDays() !== null && (
                      <span className="ml-2 text-muted-foreground">
                        ({calculateDays()} days notice)
                      </span>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Refund Calculation */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Refund Calculation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span>Security Deposit:</span>
                  <span>₹{booking?.securityDeposit}</span>
                </div>
                {prediction.deducted && (
                  <>
                    <div className="flex justify-between text-red-600">
                      <span>Less: Rent for {prediction.unservedDays} days:</span>
                      <span>-₹{prediction.rentCharge.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-orange-600 bg-orange-50 p-3 rounded-md">
                      <AlertTriangle className="h-4 w-4" />
                      <div>
                        <p className="font-medium">{prediction.reason}</p>
                        <p className="text-xs">Rent for unserved notice period deducted from security deposit</p>
                      </div>
                    </div>
                  </>
                )}
                {!prediction.deducted && (
                  <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 p-3 rounded-md">
                    <span className="font-medium">✓ Full refund - 30+ days notice given</span>
                  </div>
                )}
                <div className="border-t pt-2 flex justify-between font-medium text-lg">
                  <span>Final Refund Amount:</span>
                  <span className={prediction.deducted ? "text-orange-600" : "text-green-600"}>
                    ₹{prediction.refund}
                  </span>
                </div>
                {prediction.deducted && (
                  <div className="text-sm text-slate-600 bg-slate-50 p-3 rounded-md">
                    <p className="font-medium">Refund Breakdown:</p>
                    <p>• Security Deposit: ₹{booking?.securityDeposit}</p>
                    <p>• Advance Deducted: -₹{booking?.advanceAmount || '0'}</p>
                    <p className="font-medium mt-1">• Final Refund: ₹{prediction.refund}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Checkout Form */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="actualCheckoutDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Actual Checkout Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} data-testid="input-checkout-date" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="refundReason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Additional Notes (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Any additional notes about the checkout or refund..."
                        {...field}
                        data-testid="textarea-refund-notes"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => onOpenChange(false)}
                  data-testid="button-cancel-checkout"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={checkoutMutation.isPending}
                  data-testid="button-confirm-checkout"
                >
                  {checkoutMutation.isPending ? "Processing..." : "Confirm Checkout"}
                </Button>
              </div>
            </form>
          </Form>

          {/* Success Message */}
          {refundCalculation && (
            <Card className="border-green-200 bg-green-50">
              <CardContent className="pt-6">
                <div className="text-center space-y-2">
                  <h3 className="text-lg font-medium text-green-800">Checkout Completed Successfully!</h3>
                  <p className="text-green-700">
                    Refund Amount: ₹{refundCalculation.finalRefund}
                  </p>
                  <p className="text-sm text-green-600">{refundCalculation.refundReason}</p>
                  <Button 
                    onClick={() => onOpenChange(false)} 
                    className="mt-4"
                    data-testid="button-close-success"
                  >
                    Close
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}