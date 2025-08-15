import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

const noticeSchema = z.object({
  noticeDate: z.string().min(1, "Notice date is required"),
});

type NoticeFormData = z.infer<typeof noticeSchema>;

interface NoticeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: any;
}

export function NoticeModal({ open, onOpenChange, booking }: NoticeModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<NoticeFormData>({
    resolver: zodResolver(noticeSchema),
    defaultValues: {
      noticeDate: new Date().toISOString().split('T')[0],
    },
  });

  // Validate notice date is not before check-in date
  const validateNoticeDate = (noticeDate: string) => {
    if (!booking?.checkInDate) return true;
    const notice = new Date(noticeDate);
    const checkIn = new Date(booking.checkInDate);
    return notice >= checkIn;
  };

  const noticeMutation = useMutation({
    mutationFn: async (data: NoticeFormData) => {
      const response = await fetch(`/api/bookings/${booking.id}/notice`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        throw new Error('Failed to record notice');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bookings'] });
      toast({
        title: "Checkout Notice Recorded",
        description: "30-day checkout notice has been recorded successfully",
      });
      onOpenChange(false);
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
        description: "Failed to record checkout notice",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: NoticeFormData) => {
    if (!validateNoticeDate(data.noticeDate)) {
      toast({
        title: "Invalid Notice Date",
        description: "Notice date cannot be before the check-in date",
        variant: "destructive",
      });
      return;
    }
    noticeMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]" data-testid="modal-checkout-notice">
        <DialogHeader>
          <DialogTitle>Record Checkout Notice - {booking?.guestName}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Policy Information */}
          <Card className="border-orange-200 bg-orange-50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-orange-700">
                <AlertCircle className="h-5 w-5" />
                30-Day Notice Policy
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-orange-700 space-y-2">
                <p>• Guests must provide 30 days notice before checkout</p>
                <p>• If checkout occurs within 30 days of notice, advance amount will be deducted</p>
                <p>• If 30+ days notice is given, full security deposit will be refunded</p>
              </div>
            </CardContent>
          </Card>

          {/* Booking Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <CalendarDays className="h-5 w-5" />
                Current Booking
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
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
                  <span className="font-medium">Security Deposit:</span> ₹{booking?.securityDeposit}
                </div>
                <div>
                  <span className="font-medium">Advance Amount:</span> ₹{booking?.advanceAmount || '0'}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notice Form */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="noticeDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notice Date</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        {...field} 
                        min={booking?.checkInDate || undefined}
                        data-testid="input-notice-date" 
                      />
                    </FormControl>
                    <FormMessage />
                    {booking?.checkInDate && (
                      <p className="text-sm text-muted-foreground">
                        Notice date cannot be before check-in date ({booking.checkInDate})
                      </p>
                    )}
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => onOpenChange(false)}
                  data-testid="button-cancel-notice"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={noticeMutation.isPending}
                  data-testid="button-record-notice"
                >
                  {noticeMutation.isPending ? "Recording..." : "Record Notice"}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}