import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";

import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IndianRupee, Plus, Search, CreditCard, Calendar, Receipt, PlusCircle } from "lucide-react";
import { PaymentModal } from "@/components/modals/payment-modal";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function Receipts() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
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
  }, [isAuthenticated, isLoading, toast]);

  const { data: payments = [], isLoading: paymentsLoading } = useQuery<any[]>({
    queryKey: ['/api/payments'],
    enabled: isAuthenticated,
  });

  // Filter payments based on search and type
  const filteredPayments = payments.filter((payment: any) => {
    const matchesSearch = payment.bookingId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         payment.transactionId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         payment.notes?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === "all" || payment.paymentType === typeFilter;
    return matchesSearch && matchesType;
  });

  // Payment stats
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  const paymentStats = {
    totalAmount: payments.reduce((sum: number, payment: any) => sum + parseFloat(payment.amount), 0),
    monthlyRent: payments.filter((payment: any) => payment.paymentType === 'rent').reduce((sum: number, payment: any) => sum + parseFloat(payment.amount), 0),
    deposits: payments.filter((payment: any) => payment.paymentType === 'deposit').reduce((sum: number, payment: any) => sum + parseFloat(payment.amount), 0),
    thisMonth: payments.filter((payment: any) => payment.paymentMonth === currentMonth).reduce((sum: number, payment: any) => sum + parseFloat(payment.amount), 0),
  };

  const getPaymentTypeBadge = (type: string) => {
    switch (type) {
      case 'rent':
        return { variant: 'default' as const, label: 'Rent' };
      case 'deposit':
        return { variant: 'secondary' as const, label: 'Security Deposit' };
      case 'advance':
        return { variant: 'outline' as const, label: 'Advance' };
      case 'utility':
        return { variant: 'destructive' as const, label: 'Utility' };
      default:
        return { variant: 'secondary' as const, label: type };
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'cash':
        return <IndianRupee className="h-4 w-4" />;
      case 'upi':
      case 'bank_transfer':
      case 'card':
        return <CreditCard className="h-4 w-4" />;
      default:
        return <Receipt className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div>
      <main className="flex-1 overflow-y-auto">
        <Header 
          title="Receipts Management"
          subtitle="Track rent collections, deposits, part payments, and all payment transactions"
          action={
            <div className="flex gap-2">
              <Button onClick={() => setShowPaymentModal(true)} data-testid="button-collect-payment">
                <Plus className="mr-2 h-4 w-4" />
                Collect Payment
              </Button>
            </div>
          }
        />

        <div className="p-4 md:p-6">
          {/* Payment Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Total Collections</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-total-collections">
                      ₹{paymentStats.totalAmount.toLocaleString()}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <IndianRupee className="text-green-600 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Monthly Rent</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-monthly-rent-total">
                      ₹{paymentStats.monthlyRent.toLocaleString()}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Calendar className="text-primary text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Security Deposits</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-deposits-total">
                      ₹{paymentStats.deposits.toLocaleString()}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <Receipt className="text-yellow-600 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">This Month</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1" data-testid="text-this-month-total">
                      ₹{paymentStats.thisMonth.toLocaleString()}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <CreditCard className="text-purple-600 text-xl" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
                    <Input
                      placeholder="Search payments by booking ID, transaction ID, or notes..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                      data-testid="input-search-payments"
                    />
                  </div>
                </div>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-full md:w-48" data-testid="select-type-filter">
                    <SelectValue placeholder="Filter by type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="rent">Monthly Rent</SelectItem>
                    <SelectItem value="deposit">Security Deposit</SelectItem>
                    <SelectItem value="advance">Advance</SelectItem>
                    <SelectItem value="utility">Utility</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Payments Table */}
          <Card>
            <CardHeader>
              <CardTitle>All Payments ({filteredPayments.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {paymentsLoading ? (
                <div className="space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-4 bg-slate-200 rounded w-full mb-2"></div>
                      <div className="h-3 bg-slate-200 rounded w-3/4"></div>
                    </div>
                  ))}
                </div>
              ) : filteredPayments.length === 0 ? (
                <div className="text-center py-12">
                  <IndianRupee className="h-16 w-16 mx-auto text-slate-300 mb-4" />
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">
                    {searchTerm || typeFilter !== "all" ? "No payments found" : "No payments recorded"}
                  </h3>
                  <p className="text-slate-600 mb-6">
                    {searchTerm || typeFilter !== "all" 
                      ? "Try adjusting your filters to see more results"
                      : "Payment records will appear here as you collect rent and deposits"
                    }
                  </p>
                  {!searchTerm && typeFilter === "all" && (
                    <Button onClick={() => setShowPaymentModal(true)} data-testid="button-first-payment">
                      <Plus className="mr-2 h-4 w-4" />
                      Record First Payment
                    </Button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Payment Date</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Payment Status</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Booking ID</TableHead>
                        <TableHead>Month</TableHead>
                        <TableHead>Transaction ID</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredPayments.map((payment: any) => {
                        const typeBadge = getPaymentTypeBadge(payment.paymentType);
                        return (
                          <TableRow key={payment.id} data-testid={`row-payment-${payment.id}`}>
                            <TableCell className="font-medium" data-testid={`text-payment-date-${payment.id}`}>
                              {new Date(payment.paymentDate).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              <Badge variant={typeBadge.variant} data-testid={`badge-payment-type-${payment.id}`}>
                                {typeBadge.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-semibold text-green-600" data-testid={`text-payment-amount-${payment.id}`}>
                              ₹{parseFloat(payment.amount).toLocaleString()}
                            </TableCell>
                            <TableCell>
                              {payment.isPartPayment ? (
                                <div className="space-y-1">
                                  <Badge variant="outline" className="text-orange-600 border-orange-300">
                                    Part Payment
                                  </Badge>
                                  {payment.remainingAmount && parseFloat(payment.remainingAmount) > 0 && (
                                    <div className="text-xs text-red-600">
                                      Remaining: ₹{parseFloat(payment.remainingAmount).toLocaleString()}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <Badge variant="default" className="text-green-600 bg-green-50 border-green-300">
                                  Full Payment
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {getPaymentMethodIcon(payment.paymentMethod)}
                                <span className="text-sm capitalize" data-testid={`text-payment-method-${payment.id}`}>
                                  {payment.paymentMethod.replace('_', ' ')}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-sm text-slate-600" data-testid={`text-booking-id-${payment.id}`}>
                              {payment.bookingId}
                            </TableCell>
                            <TableCell className="text-sm" data-testid={`text-payment-month-${payment.id}`}>
                              {payment.paymentMonth || '-'}
                            </TableCell>
                            <TableCell className="text-sm text-slate-500" data-testid={`text-transaction-id-${payment.id}`}>
                              {payment.transactionId || '-'}
                            </TableCell>
                            <TableCell>
                              <Button variant="outline" size="sm" data-testid={`button-view-payment-${payment.id}`}>
                                View Receipt
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <PaymentModal open={showPaymentModal} onOpenChange={setShowPaymentModal} />
    </div>
  );
}
