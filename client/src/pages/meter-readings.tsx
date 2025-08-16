import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Upload, Zap, Calculator, FileText, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { MeterReading, Property, Room, InsertMeterReading } from '@shared/schema';

const formSchema = z.object({
  propertyId: z.string().min(1, "Property is required"),
  roomId: z.string().optional(),
  meterNumber: z.string().min(1, "Meter number is required"),
  readingDate: z.string().min(1, "Reading date is required"),
  currentReading: z.number().min(0, "Current reading must be positive"),
  previousReading: z.number().min(0, "Previous reading must be positive"),
  ratePerUnit: z.number().min(0, "Rate per unit must be positive"),
  readingPeriod: z.string().min(1, "Reading period is required"), // YYYY-MM format
  bimonthlyCharges: z.number().min(0, "Bimonthly charges must be positive").optional(),
  notes: z.string().optional(),
}).refine((data) => {
  // Transform the special "all rooms" value to undefined for validation
  if (data.roomId === '__all_rooms__') {
    data.roomId = undefined;
  }
  return true;
});

type FormData = z.infer<typeof formSchema>;

export default function MeterReadingsPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProperty, setSelectedProperty] = useState<string>('all');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: meterReadings = [], isLoading: readingsLoading } = useQuery<MeterReading[]>({
    queryKey: ['/api/meter-readings'],
  });

  const { data: properties = [] } = useQuery<Property[]>({
    queryKey: ['/api/properties'],
  });

  const { data: rooms = [] } = useQuery<Room[]>({
    queryKey: ['/api/rooms'],
  });

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      propertyId: '',
      roomId: '',
      meterNumber: '',
      readingDate: '',
      currentReading: 0,
      previousReading: 0,
      ratePerUnit: 0,
      readingPeriod: '',
      bimonthlyCharges: 0,
      notes: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const unitsConsumed = data.currentReading - data.previousReading;
      const totalAmount = unitsConsumed * data.ratePerUnit;
      
      const readingData: InsertMeterReading = {
        ...data,
        roomId: (data.roomId === '__all_rooms__' || data.roomId === '' || !data.roomId) ? undefined : data.roomId,
        unitsConsumed: unitsConsumed.toString(),
        totalAmount: totalAmount.toString(),
        currentReading: data.currentReading.toString(),
        previousReading: data.previousReading.toString(),
        ratePerUnit: data.ratePerUnit.toString(),
        bimonthlyCharges: (data.bimonthlyCharges || 0).toString(),
        isProcessed: false,
      };
      await apiRequest('POST', '/api/meter-readings', readingData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/meter-readings'] });
      setIsDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Meter reading added successfully",
      });
    },
    onError: (error: any) => {
      console.error('Error creating meter reading:', error);
      
      // Check if it's a duplicate entry error
      const errorMessage = error?.response?.data?.message || "Failed to add meter reading";
      const conflictType = error?.response?.data?.conflictType;
      
      let description = errorMessage;
      let title = "Error";
      
      if (conflictType === "exact_duplicate") {
        title = "Duplicate Entry";
        description = "This meter reading already exists for the selected property and period.";
      } else if (conflictType === "all_rooms_exists") {
        title = "Entry Conflict";
        description = "Cannot add specific room entry. An 'All Rooms' entry already exists for this meter and period.";
      } else if (conflictType === "specific_rooms_exist") {
        title = "Entry Conflict";
        description = "Cannot add 'All Rooms' entry. Specific room entries already exist for this meter and period.";
      }
      
      toast({
        title: title,
        description: description,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/meter-readings/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/meter-readings'] });
      toast({
        title: "Success",
        description: "Meter reading deleted successfully",
      });
    },
    onError: (error: any) => {
      console.error('Error deleting meter reading:', error);
      const errorMessage = error?.response?.data?.message || "Failed to delete meter reading";
      const hasInvoices = error?.response?.data?.hasInvoices;
      
      toast({
        title: hasInvoices ? "Cannot Delete" : "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FormData) => {
    createMutation.mutate(data);
  };

  const handleDeleteReading = (id: string, isProcessed: boolean) => {
    if (isProcessed) {
      toast({
        title: "Cannot Delete",
        description: "Processed meter readings cannot be deleted as they may be included in generated invoices.",
        variant: "destructive",
      });
      return;
    }

    if (window.confirm("Are you sure you want to delete this meter reading? This action cannot be undone.")) {
      deleteMutation.mutate(id);
    }
  };

  const filteredReadings = meterReadings.filter((reading: MeterReading) => {
    const matchesSearch = reading.meterNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         reading.readingPeriod.includes(searchTerm);
    const matchesProperty = selectedProperty === 'all' || reading.propertyId === selectedProperty;
    return matchesSearch && matchesProperty;
  });

  const propertyRooms = rooms.filter(room => 
    form.watch('propertyId') ? room.propertyId === form.watch('propertyId') : true
  );

  const totalReadings = meterReadings.length;
  const unprocessedReadings = meterReadings.filter(r => !r.isProcessed).length;
  const totalConsumption = meterReadings.reduce((sum, reading) => 
    sum + parseFloat(reading.unitsConsumed || '0'), 0
  );
  const totalAmount = meterReadings.reduce((sum, reading) => 
    sum + parseFloat(reading.totalAmount || '0'), 0
  );

  if (readingsLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading meter readings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">EB Meter Readings</h1>
        <p className="text-slate-600">Import and manage electricity meter readings for consumption-based billing</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Readings</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-readings">{totalReadings}</div>
            <p className="text-xs text-muted-foreground">
              {unprocessedReadings} unprocessed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Consumption</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-consumption">
              {totalConsumption.toFixed(2)} kWh
            </div>
            <p className="text-xs text-muted-foreground">
              Current billing period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Amount</CardTitle>
            <Calculator className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-amount">
              ₹{totalAmount.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              Electricity charges
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Rate</CardTitle>
            <Calculator className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-avg-rate">
              ₹{totalConsumption > 0 ? (totalAmount / totalConsumption).toFixed(2) : '0.00'}
            </div>
            <p className="text-xs text-muted-foreground">
              Per kWh
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Header with Search and Add Button */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 flex gap-4">
          <Input
            placeholder="Search by meter number or period..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
            data-testid="input-search-readings"
          />
          <Select value={selectedProperty} onValueChange={setSelectedProperty}>
            <SelectTrigger className="w-[200px]" data-testid="select-property-filter">
              <SelectValue placeholder="Filter by property" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Properties</SelectItem>
              {properties.map((property) => (
                <SelectItem key={property.id} value={property.id}>
                  {property.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" data-testid="button-import-csv">
            <Upload className="h-4 w-4 mr-2" />
            Import CSV
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-reading">
                <Plus className="h-4 w-4 mr-2" />
                Add Reading
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Add Meter Reading</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="propertyId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Property</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-property">
                              <SelectValue placeholder="Select a property" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {properties.map((property) => (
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
                        <FormLabel>Room (Optional)</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-room">
                              <SelectValue placeholder="Select a room" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="__all_rooms__">All Rooms</SelectItem>
                            {propertyRooms.map((room) => (
                              <SelectItem key={room.id} value={room.id}>
                                Room {room.roomNumber}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="meterNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Meter Number</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="e.g., MTR001" data-testid="input-meter-number" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="readingDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reading Date</FormLabel>
                          <FormControl>
                            <Input {...field} type="date" data-testid="input-reading-date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="previousReading"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Previous Reading (kWh)</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              step="0.01"
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              data-testid="input-previous-reading"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="currentReading"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Current Reading (kWh)</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              step="0.01"
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              data-testid="input-current-reading"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="ratePerUnit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Rate per Unit (₹)</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              step="0.01"
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              data-testid="input-rate-per-unit"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="readingPeriod"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Billing Period</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="YYYY-MM" data-testid="input-reading-period" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="bimonthlyCharges"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bimonthly EB Charges (₹)</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            step="0.01"
                            min="0"
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                            placeholder="Enter fixed bimonthly charges"
                            data-testid="input-bimonthly-charges"
                          />
                        </FormControl>
                        <p className="text-xs text-gray-600 mt-1">
                          Optional: Fixed bimonthly electricity charges (separate from unit-based consumption)
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes (Optional)</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Additional notes..." data-testid="input-notes" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                      data-testid="button-cancel"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createMutation.isPending}
                      data-testid="button-submit-reading"
                    >
                      {createMutation.isPending ? 'Adding...' : 'Add Reading'}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Readings Table */}
      <Card>
        <CardHeader>
          <CardTitle>Meter Readings ({filteredReadings.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Meter Number</TableHead>
                <TableHead>Property</TableHead>
                <TableHead>Room</TableHead>
                <TableHead>Reading Date</TableHead>
                <TableHead>Consumption</TableHead>
                <TableHead>Rate</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Bimonthly EB</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredReadings.map((reading) => {
                const property = properties.find(p => p.id === reading.propertyId);
                const room = rooms.find(r => r.id === reading.roomId);
                return (
                  <TableRow key={reading.id} data-testid={`row-reading-${reading.id}`}>
                    <TableCell className="font-medium">{reading.meterNumber}</TableCell>
                    <TableCell>{property?.name || 'Unknown Property'}</TableCell>
                    <TableCell>{room ? `Room ${room.roomNumber}` : 'All Rooms'}</TableCell>
                    <TableCell>{new Date(reading.readingDate).toLocaleDateString()}</TableCell>
                    <TableCell>{parseFloat(reading.unitsConsumed || '0').toFixed(2)} kWh</TableCell>
                    <TableCell>₹{parseFloat(reading.ratePerUnit || '0').toFixed(2)}</TableCell>
                    <TableCell>₹{parseFloat(reading.totalAmount || '0').toFixed(2)}</TableCell>
                    <TableCell>
                      {reading.bimonthlyCharges && parseFloat(reading.bimonthlyCharges) > 0 ? (
                        <span className="text-green-600 font-medium">
                          ₹{parseFloat(reading.bimonthlyCharges).toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </TableCell>
                    <TableCell>{reading.readingPeriod}</TableCell>
                    <TableCell>
                      <Badge variant={reading.isProcessed ? "default" : "secondary"}>
                        {reading.isProcessed ? 'Processed' : 'Pending'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteReading(reading.id, reading.isProcessed)}
                        disabled={deleteMutation.isPending}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        data-testid={`button-delete-${reading.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredReadings.length === 0 && (
                <TableRow>
                  <TableCell colSpan={11} className="text-center py-8">
                    <div className="text-muted-foreground">
                      {searchTerm || selectedProperty !== 'all'
                        ? 'No meter readings found matching your filters.'
                        : 'No meter readings found. Add your first reading to get started.'}
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}