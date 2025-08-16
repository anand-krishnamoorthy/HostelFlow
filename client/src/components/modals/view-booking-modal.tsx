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
import { format } from "date-fns";

interface ViewBookingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: any;
}

export function ViewBookingModal({ open, onOpenChange, booking }: ViewBookingModalProps) {
  const { toast } = useToast();

  if (!booking) return null;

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