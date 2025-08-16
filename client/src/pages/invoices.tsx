import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { FileText, Download, Plus, Calendar, IndianRupee, Eye, User, Phone, ChevronDown, ChevronRight, Zap, UserPlus, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

interface Invoice {
  id: string;
  propertyId: string;
  bookingId: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  invoiceNumber: string;
  invoiceMonth: string;
  totalAmount: string;
  status: string;
  dueDate: string;
  paidAt?: string;
  createdAt: string;
  property?: any;
}

interface InvoiceItem {
  id: string;
  itemType: string;
  description: string;
  quantity: string;
  unitRate: string;
  amount: string;
}

interface InvoiceWithItems extends Invoice {
  items?: InvoiceItem[];
}

// Helper component to display detailed invoice breakdown
function InvoiceCard({ invoice, onStatusUpdate }: { invoice: InvoiceWithItems; onStatusUpdate: (id: string, status: string) => void }) {
  const [isExpanded, setIsExpanded] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'sent': return 'bg-blue-100 text-blue-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(typeof amount === 'string' ? parseFloat(amount) : amount);
  };

  return (
    <div className="border rounded-lg p-4 hover:bg-slate-50">
      <div className="flex justify-between items-start">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-3">
            <h3 className="font-semibold text-lg" data-testid={`text-invoice-number-${invoice.id}`}>
              {invoice.invoiceNumber}
            </h3>
            <Badge className={getStatusColor(invoice.status)}>
              {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="ml-auto"
              data-testid={`button-expand-${invoice.id}`}
            >
              {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              Calculation Details
            </Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-sm text-slate-600">
            <div>
              <span className="font-medium">Customer:</span>
              <div className="font-semibold text-slate-800">{invoice.customerName}</div>
              {invoice.customerPhone && (
                <div className="text-xs text-slate-500">{invoice.customerPhone}</div>
              )}
            </div>
            
            <div>
              <span className="font-medium">Month:</span>
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                {new Date(invoice.invoiceMonth + '-01').toLocaleDateString('en-IN', { 
                  month: 'long', 
                  year: 'numeric' 
                })}
              </div>
            </div>
            
            <div>
              <span className="font-medium">Amount:</span>
              <div className="flex items-center gap-1 text-green-600 font-semibold">
                <IndianRupee className="h-4 w-4" />
                {formatCurrency(invoice.totalAmount)}
              </div>
            </div>
            
            <div>
              <span className="font-medium">Due Date:</span>
              <div>{new Date(invoice.dueDate).toLocaleDateString('en-IN')}</div>
            </div>
            
            <div>
              <span className="font-medium">Created:</span>
              <div>{new Date(invoice.createdAt).toLocaleDateString('en-IN')}</div>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {invoice.status !== 'paid' && (
            <Select 
              value={invoice.status} 
              onValueChange={(status) => onStatusUpdate(invoice.id, status)}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
              </SelectContent>
            </Select>
          )}
          
          <Button variant="outline" size="sm" data-testid={`button-download-${invoice.id}`}>
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {/* Detailed Breakdown - Collapsible */}
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CollapsibleContent className="mt-4">
          <div className="border-t pt-4 space-y-3">
            <h4 className="font-medium text-slate-800 flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Detailed Calculation Breakdown
            </h4>
            
            {invoice.items && invoice.items.length > 0 ? (
              <div className="space-y-3">
                {invoice.items.map((item, index) => (
                  <div key={index} className="bg-slate-50 rounded-lg p-3">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={item.itemType === 'rent' ? 'default' : 'secondary'}>
                          {item.itemType === 'rent' ? 'Rent' : 'Electricity'}
                        </Badge>
                        <span className="font-medium text-slate-700">
                          {formatCurrency(item.amount)}
                        </span>
                      </div>
                    </div>
                    
                    <div className="text-sm text-slate-600 whitespace-pre-line">
                      {item.description}
                    </div>
                  </div>
                ))}
                
                {/* Total */}
                <div className="border-t pt-3 flex justify-between items-center">
                  <span className="font-semibold text-slate-800">Total Amount:</span>
                  <span className="font-bold text-green-600 text-lg">
                    {formatCurrency(invoice.totalAmount)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-slate-500 text-sm">No calculation details available</div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
      
      {invoice.paidAt && (
        <div className="mt-2 text-sm text-green-600">
          ✓ Paid on {new Date(invoice.paidAt).toLocaleDateString('en-IN')}
        </div>
      )}
    </div>
  );
}

export default function InvoicesPage() {
  const { toast } = useToast();
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);
  
  // Manual Invoice Creation State
  const [selectedBookingId, setSelectedBookingId] = useState<string>("");
  const [manualInvoiceMonth, setManualInvoiceMonth] = useState<string>("");
  const [guestSearchTerm, setGuestSearchTerm] = useState<string>("");
  const [showGuestDropdown, setShowGuestDropdown] = useState<boolean>(false);
  const [selectedGuest, setSelectedGuest] = useState<any>(null);
  const guestSearchRef = useRef<HTMLDivElement>(null);

  const { data: properties = [] } = useQuery({
    queryKey: ['/api/properties'],
  });

  const { data: invoices = [], isLoading } = useQuery<InvoiceWithItems[]>({
    queryKey: ['/api/invoices'],
  });

  // Query for active bookings for manual invoice creation
  const { data: activeBookings = [] } = useQuery({
    queryKey: ['/api/bookings/active'],
  });

  const previewInvoiceMutation = useMutation({
    mutationFn: async (data: { propertyId: string; month: string }) => {
      console.log("Preview mutation called with:", data);
      const response = await apiRequest('POST', '/api/invoices/preview', data);
      const jsonData = await response.json();
      console.log("Preview API response:", jsonData);
      return jsonData;
    },
    onSuccess: (data) => {
      console.log("Preview mutation success with data:", data);
      console.log("Preview data structure:", {
        property: data?.property,
        totalCustomers: data?.totalCustomers,
        grandTotal: data?.grandTotal,
        previewsLength: data?.previews?.length,
        firstPreview: data?.previews?.[0]
      });
      setPreviewData(data);
      setShowPreview(true);
    },
    onError: (error) => {
      toast({
        title: "Preview Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const generateInvoiceMutation = useMutation({
    mutationFn: async (data: { propertyId: string; month: string }) => {
      await apiRequest('POST', '/api/invoices/generate', data);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/invoices'] });
      toast({
        title: "Invoices Generated",
        description: `Successfully generated ${data.count} customer invoices.`,
      });
      setSelectedPropertyId("");
      setSelectedMonth("");
      setShowPreview(false);
    },
    onError: (error) => {
      toast({
        title: "Generation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (data: { id: string; status: string }) => {
      await apiRequest('PATCH', `/api/invoices/${data.id}/status`, { status: data.status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/invoices'] });
      toast({
        title: "Status Updated",
        description: "Invoice status has been updated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Manual Invoice Creation Mutation
  const createManualInvoiceMutation = useMutation({
    mutationFn: async (data: { bookingId: string; month: string }) => {
      return await apiRequest('POST', '/api/invoices/manual', data);
    },
    onSuccess: (invoice: any) => {
      toast({
        title: "Manual Invoice Created",
        description: `Invoice created for ${invoice.customerName} (${invoice.invoiceMonth}). This guest is now excluded from automated month-end generation.`,
      });
      // Reset form
      setSelectedBookingId("");
      setManualInvoiceMonth("");
      setGuestSearchTerm("");
      setSelectedGuest(null);
      setShowGuestDropdown(false);
      // Refresh invoices
      queryClient.invalidateQueries({ queryKey: ['/api/invoices'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create manual invoice",
        variant: "destructive",
      });
    },
  });

  const getCurrentMonth = () => {
    return new Date().toISOString().slice(0, 7); // YYYY-MM format
  };

  const formatCurrency = (amount: string | number) => {
    if (!amount) return '₹0.00';
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(isNaN(numAmount) ? 0 : numAmount);
  };

  const handlePreviewInvoices = () => {
    if (!selectedPropertyId || !selectedMonth) {
      toast({
        title: "Missing Information",
        description: "Please select both property and month.",
        variant: "destructive",
      });
      return;
    }

    previewInvoiceMutation.mutate({
      propertyId: selectedPropertyId,
      month: selectedMonth
    });
  };

  const handleGenerateInvoice = () => {
    if (!selectedPropertyId || !selectedMonth) {
      toast({
        title: "Missing Information",
        description: "Please select both property and month.",
        variant: "destructive",
      });
      return;
    }

    generateInvoiceMutation.mutate({
      propertyId: selectedPropertyId,
      month: selectedMonth
    });
  };

  const handleCreateManualInvoice = () => {
    if (!selectedBookingId || !manualInvoiceMonth) {
      toast({
        title: "Missing Information",
        description: "Please select both guest and month.",
        variant: "destructive",
      });
      return;
    }

    console.log('[DEBUG Frontend] Creating manual invoice with:', {
      bookingId: selectedBookingId,
      month: manualInvoiceMonth
    });

    createManualInvoiceMutation.mutate({
      bookingId: selectedBookingId,
      month: manualInvoiceMonth
    });
  };

  // Filter guests based on search term
  const filteredGuests = (activeBookings as any[]).filter((booking: any) => {
    if (!guestSearchTerm) return true;
    const searchLower = guestSearchTerm.toLowerCase();
    return (
      booking.guestName?.toLowerCase().includes(searchLower) ||
      booking.guestPhone?.includes(guestSearchTerm) ||
      booking.propertyName?.toLowerCase().includes(searchLower) ||
      booking.roomNumber?.toString().includes(guestSearchTerm)
    );
  });

  const handleGuestSelect = (booking: any) => {
    setSelectedGuest(booking);
    setSelectedBookingId(booking.id);
    setGuestSearchTerm(`${booking.guestName} - ${booking.propertyName} Room ${booking.roomNumber}`);
    setShowGuestDropdown(false);
  };

  const handleGuestSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setGuestSearchTerm(value);
    setShowGuestDropdown(true);
    
    // Clear selection if search term is cleared
    if (!value) {
      setSelectedGuest(null);
      setSelectedBookingId("");
    }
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

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (guestSearchRef.current && !guestSearchRef.current.contains(event.target as Node)) {
        setShowGuestDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900" data-testid="text-page-title">
            Invoice Management
          </h1>
          <p className="text-slate-600 mt-2">
            Generate and manage monthly invoices for properties
          </p>
        </div>
      </div>

      {/* Generate Invoice Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Generate Monthly Invoice
          </CardTitle>
          <CardDescription>
            Create invoices for all active tenants in a property for a specific month
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium mb-2">Property</label>
              <Select value={selectedPropertyId} onValueChange={setSelectedPropertyId}>
                <SelectTrigger data-testid="select-property">
                  <SelectValue placeholder="Select property" />
                </SelectTrigger>
                <SelectContent>
                  {(properties as any[]).map((property: any) => (
                    <SelectItem key={property.id} value={property.id}>
                      {property.name} - {property.city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex-1">
              <label className="block text-sm font-medium mb-2">Month</label>
              <Input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                data-testid="input-invoice-month"
                max={getCurrentMonth()}
              />
            </div>
            
            <div className="flex gap-2">
              <Button 
                variant="outline"
                onClick={handlePreviewInvoices}
                disabled={previewInvoiceMutation.isPending}
                data-testid="button-preview-invoice"
              >
                {previewInvoiceMutation.isPending ? "Loading..." : "Preview"}
              </Button>
              <Button 
                onClick={handleGenerateInvoice}
                disabled={generateInvoiceMutation.isPending || !previewData}
                data-testid="button-generate-invoice"
              >
                {generateInvoiceMutation.isPending ? "Generating..." : "Generate Invoices"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Manual Invoice Creation Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-green-600" />
            Create Manual Invoice
          </CardTitle>
          <CardDescription>
            Create invoice for a specific guest and month. This will exclude them from automated month-end generation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1 relative" ref={guestSearchRef}>
              <label className="block text-sm font-medium mb-2">Search Guest</label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  type="text"
                  placeholder="Search by name, phone, property, or room..."
                  value={guestSearchTerm}
                  onChange={handleGuestSearchChange}
                  onFocus={() => setShowGuestDropdown(true)}
                  className="pl-10"
                  data-testid="input-guest-search"
                />
                
                {/* Search Results Dropdown */}
                {showGuestDropdown && guestSearchTerm && filteredGuests.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 max-h-60 overflow-auto bg-white border border-slate-200 rounded-md shadow-lg">
                    {filteredGuests.slice(0, 10).map((booking: any) => (
                      <div
                        key={booking.id}
                        onClick={() => handleGuestSelect(booking)}
                        className="px-4 py-3 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-b-0"
                        data-testid={`guest-option-${booking.id}`}
                      >
                        <div className="flex items-center gap-3">
                          <User className="h-4 w-4 text-slate-400" />
                          <div className="flex-1">
                            <div className="font-medium text-slate-900">{booking.guestName}</div>
                            <div className="text-sm text-slate-500 flex items-center gap-2">
                              <Phone className="h-3 w-3" />
                              {booking.guestPhone}
                            </div>
                          </div>
                          <div className="text-right text-sm">
                            <div className="font-medium text-slate-700">{booking.propertyName}</div>
                            <div className="text-slate-500">Room {booking.roomNumber}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    {filteredGuests.length > 10 && (
                      <div className="px-4 py-2 text-center text-sm text-slate-500 bg-slate-50">
                        Showing first 10 results. Continue typing to narrow down...
                      </div>
                    )}
                  </div>
                )}
                
                {/* No Results */}
                {showGuestDropdown && guestSearchTerm && filteredGuests.length === 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg">
                    <div className="px-4 py-3 text-center text-slate-500">
                      No guests found matching "{guestSearchTerm}"
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex-1">
              <label className="block text-sm font-medium mb-2">Invoice Month</label>
              <Select value={manualInvoiceMonth} onValueChange={setManualInvoiceMonth}>
                <SelectTrigger data-testid="select-manual-month">
                  <SelectValue placeholder="Choose month" />
                </SelectTrigger>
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
            </div>
            
            <div className="flex gap-2">
              <Button 
                onClick={handleCreateManualInvoice}
                disabled={createManualInvoiceMutation.isPending || !selectedBookingId || !manualInvoiceMonth}
                className="bg-green-600 hover:bg-green-700"
                data-testid="button-create-manual-invoice"
              >
                {createManualInvoiceMutation.isPending ? "Creating..." : "Create Manual Invoice"}
              </Button>
            </div>
          </div>
          
          {/* Info about exclusion */}
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-start gap-2">
              <Zap className="h-4 w-4 text-green-600 mt-0.5" />
              <div className="text-sm text-green-700">
                <strong>Note:</strong> Creating a manual invoice will automatically exclude this guest from the automated month-end invoice generation for the selected month, preventing duplicate billing.
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Invoices List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Generated Invoices
          </CardTitle>
          <CardDescription>
            View and manage all generated invoices
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : invoices.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <FileText className="h-12 w-12 mx-auto mb-4 text-slate-400" />
              <p>No invoices generated yet</p>
              <p className="text-sm">Generate your first invoice using the form above</p>
            </div>
          ) : (
            <div className="space-y-4">
              {invoices.map((invoice) => (
                <InvoiceCard key={invoice.id} invoice={invoice} onStatusUpdate={(id, status) => updateStatusMutation.mutate({ id, status })} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invoice Preview Modal */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Invoice Preview - {previewData?.month && new Date(previewData.month + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </DialogTitle>
            <DialogDescription>
              Preview of individual customer invoices before generation. Total customers: {previewData?.totalCustomers || 0}
            </DialogDescription>
          </DialogHeader>
          
          {previewData && (
            <div className="space-y-6">
              {/* Summary */}
              <div className="bg-slate-50 rounded-lg p-4">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-slate-800">{previewData.totalCustomers}</div>
                    <div className="text-sm text-slate-600">Total Customers</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-600">{formatCurrency(previewData.grandTotal)}</div>
                    <div className="text-sm text-slate-600">Grand Total</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-blue-600">{previewData.property?.name || 'Property'}</div>
                    <div className="text-sm text-slate-600">Property</div>
                  </div>
                </div>
              </div>

              {/* Customer-wise Invoice Table */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Customer-wise Invoice Breakdown
                </h3>
                
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-200 rounded-lg">
                    <thead>
                      <tr className="bg-slate-50">
                        <th className="border border-slate-200 p-3 text-left font-semibold text-slate-700">Customer</th>
                        <th className="border border-slate-200 p-3 text-left font-semibold text-slate-700">Property</th>
                        <th className="border border-slate-200 p-3 text-left font-semibold text-slate-700">Room</th>
                        <th className="border border-slate-200 p-3 text-center font-semibold text-slate-700">Phone</th>
                        <th className="border border-slate-200 p-3 text-right font-semibold text-green-600">Rent</th>
                        <th className="border border-slate-200 p-3 text-center font-semibold text-orange-600">Electricity Type</th>
                        <th className="border border-slate-200 p-3 text-right font-semibold text-yellow-600">Electricity</th>
                        <th className="border border-slate-200 p-3 text-right font-semibold text-blue-600">Total</th>
                        <th className="border border-slate-200 p-3 text-center font-semibold text-slate-700">Days</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(!previewData.previews || previewData.previews.length === 0) ? (
                        <tr>
                          <td colSpan={9} className="border border-slate-200 p-6 text-center text-slate-500">
                            No customer preview data available. Please try again.
                          </td>
                        </tr>
                      ) : (
                        previewData.previews.map((preview: any, index: number) => {
                          const rentItem = preview.items?.find((item: any) => item.itemType === 'rent');
                          const electricityItem = preview.items?.find((item: any) => item.itemType === 'electricity');
                          const rentAmount = rentItem ? parseFloat(rentItem.amount) : 0;
                          const electricityAmount = electricityItem ? parseFloat(electricityItem.amount) : 0;
                        
                          return (
                            <tr key={index} className="hover:bg-slate-25 transition-colors">
                              <td className="border border-slate-200 p-3">
                                <div className="font-medium text-slate-800">{preview.customer.name}</div>
                                {electricityItem && (
                                  <div className="text-xs text-slate-500 mt-1">
                                    Sharing electricity with {electricityItem.numberOfOccupants} occupants
                                  </div>
                                )}
                              </td>
                              <td className="border border-slate-200 p-3">
                                <div className="font-medium text-slate-700">{previewData.property?.name}</div>
                                <div className="text-xs text-slate-500">{previewData.property?.city}</div>
                              </td>
                              <td className="border border-slate-200 p-3">
                                <div className="font-medium text-slate-700">{preview.room?.roomNumber}</div>
                                <div className="text-xs text-slate-500">{preview.room?.roomType}</div>
                              </td>
                              <td className="border border-slate-200 p-3 text-center">
                                <div className="text-sm text-slate-600">{preview.customer.phone}</div>
                              </td>
                              <td className="border border-slate-200 p-3 text-right">
                                <div className="font-semibold text-green-600">{formatCurrency(rentAmount)}</div>
                                {rentItem && (
                                  <div className="text-xs text-slate-500">
                                    {preview.billingPeriod.proratedDays}/{preview.billingPeriod.totalDaysInMonth} days
                                  </div>
                                )}
                              </td>
                              <td className="border border-slate-200 p-3 text-center">
                                <div className="font-medium text-orange-600 text-sm">
                                  {preview.electricityType || 'N/A'}
                                </div>
                                {preview.electricityType === 'Day Rent' && (
                                  <div className="text-xs text-orange-500 mt-1">
                                    Day-based billing
                                  </div>
                                )}
                              </td>
                              <td className="border border-slate-200 p-3 text-right">
                                <div className="font-semibold text-yellow-600">
                                  {electricityAmount > 0 ? formatCurrency(electricityAmount) : '-'}
                                </div>
                                {electricityItem && (
                                  <div className="text-xs text-slate-500">
                                    {electricityItem.totalUnits} units ÷ {electricityItem.numberOfOccupants}
                                  </div>
                                )}
                              </td>
                              <td className="border border-slate-200 p-3 text-right">
                                <div className="font-bold text-blue-600 text-lg">{formatCurrency(preview.totalAmount)}</div>
                              </td>
                              <td className="border border-slate-200 p-3 text-center">
                                <div className="text-sm font-medium text-slate-600">
                                  {preview.billingPeriod.proratedDays}
                                </div>
                                <div className="text-xs text-slate-500">
                                  of {preview.billingPeriod.totalDaysInMonth}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                      {/* Total Row */}
                      {previewData.previews?.length > 0 && (
                        <tr className="bg-slate-100 font-bold">
                          <td colSpan={4} className="border border-slate-200 p-3 text-right font-bold text-slate-800">
                            Total ({previewData.totalCustomers} customers):
                          </td>
                          <td className="border border-slate-200 p-3 text-right font-bold text-green-600">
                            {formatCurrency(previewData.previews.reduce((sum: number, p: any) => {
                              const rentItem = p.items.find((item: any) => item.itemType === 'rent');
                              return sum + (rentItem ? parseFloat(rentItem.amount) : 0);
                            }, 0))}
                          </td>
                          <td className="border border-slate-200 p-3"></td>
                          <td className="border border-slate-200 p-3 text-right font-bold text-yellow-600">
                            {formatCurrency(previewData.previews.reduce((sum: number, p: any) => {
                              const electricityItem = p.items.find((item: any) => item.itemType === 'electricity');
                              return sum + (electricityItem ? parseFloat(electricityItem.amount) : 0);
                            }, 0))}
                          </td>
                          <td className="border border-slate-200 p-3 text-right font-bold text-blue-600 text-lg">
                            {formatCurrency(previewData.grandTotal)}
                          </td>
                          <td className="border border-slate-200 p-3"></td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button variant="outline" onClick={() => setShowPreview(false)}>
                  Close Preview
                </Button>
                <Button 
                  onClick={handleGenerateInvoice}
                  disabled={generateInvoiceMutation.isPending}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {generateInvoiceMutation.isPending ? "Generating..." : `Generate ${previewData.totalCustomers} Invoices`}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}