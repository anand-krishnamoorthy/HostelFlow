import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MessageSquare, Send, Clock, CheckCircle, XCircle, User, Phone, Calendar, Plus, MessageCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

interface Communication {
  id: string;
  recipientType: string;
  recipientId: string;
  recipientPhone: string;
  recipientName: string;
  messageType: string;
  channel: string;
  messageContent: string;
  status: string;
  sentAt?: string;
  createdAt: string;
}

interface MessageTemplate {
  id: string;
  name: string;
  category: string;
  messageType: string;
  subject?: string;
  templateContent: string;
  variables?: string;
  isActive: boolean;
}

export default function MessagingPage() {
  const { toast } = useToast();
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [messageForm, setMessageForm] = useState({
    recipientType: 'customer',
    recipientId: '',
    phone: '',
    name: '',
    messageType: 'custom',
    content: ''
  });

  const { data: communications = [], isLoading: loadingCommunications } = useQuery<Communication[]>({
    queryKey: ['/api/communications'],
  });

  const { data: templates = [] } = useQuery<MessageTemplate[]>({
    queryKey: ['/api/message-templates'],
  });

  const { data: bookings = [] } = useQuery({
    queryKey: ['/api/bookings'],
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest('POST', '/api/communications/send', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/communications'] });
      toast({
        title: "Message Sent",
        description: "SMS message has been sent successfully.",
      });
      setShowSendDialog(false);
      setMessageForm({
        recipientType: 'customer',
        recipientId: '',
        phone: '',
        name: '',
        messageType: 'custom',
        content: ''
      });
    },
    onError: (error) => {
      toast({
        title: "Send Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const sendBookingConfirmationMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      await apiRequest('POST', `/api/communications/booking-confirmation/${bookingId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/communications'] });
      toast({
        title: "Confirmation Sent",
        description: "Booking confirmation SMS has been sent.",
      });
    },
    onError: (error) => {
      toast({
        title: "Send Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'sent':
        return 'bg-green-100 text-green-800';
      case 'delivered':
        return 'bg-blue-100 text-blue-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent':
      case 'delivered':
        return <CheckCircle className="h-4 w-4" />;
      case 'failed':
        return <XCircle className="h-4 w-4" />;
      case 'pending':
        return <Clock className="h-4 w-4" />;
      default:
        return <MessageSquare className="h-4 w-4" />;
    }
  };

  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplate(templateId);
    if (templateId === "none") {
      setMessageForm(prev => ({
        ...prev,
        content: '',
        messageType: 'custom'
      }));
      return;
    }
    
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setMessageForm(prev => ({
        ...prev,
        content: template.templateContent,
        messageType: template.messageType
      }));
    }
  };

  const handleSendMessage = () => {
    if (!messageForm.phone || !messageForm.name || !messageForm.content) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    sendMessageMutation.mutate(messageForm);
  };

  const handleQuickBookingConfirmation = (bookingId: string) => {
    sendBookingConfirmationMutation.mutate(bookingId);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900" data-testid="text-page-title">
            SMS Communication
          </h1>
          <p className="text-slate-600 mt-2">
            Send automated SMS notifications and manage communication history
          </p>
        </div>
        <Dialog open={showSendDialog} onOpenChange={setShowSendDialog}>
          <DialogTrigger asChild>
            <Button data-testid="button-send-message">
              <Send className="h-4 w-4 mr-2" />
              Send Message
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Send SMS Message</DialogTitle>
              <DialogDescription>
                Send a custom SMS message to a customer, lead, or staff member
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Template (Optional)</label>
                <Select value={selectedTemplate} onValueChange={handleTemplateChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a template" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Template</SelectItem>
                    {templates.filter(t => t.isActive).map((template) => (
                      <SelectItem key={template.id} value={template.id}>
                        {template.name} - {template.subject}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Recipient Type</label>
                <Select value={messageForm.recipientType} onValueChange={(value) => 
                  setMessageForm(prev => ({ ...prev, recipientType: value }))
                }>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="customer">Customer</SelectItem>
                    <SelectItem value="lead">Lead</SelectItem>
                    <SelectItem value="staff">Staff</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Recipient Name</label>
                <Input
                  value={messageForm.name}
                  onChange={(e) => setMessageForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter recipient name"
                  data-testid="input-recipient-name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Phone Number</label>
                <Input
                  value={messageForm.phone}
                  onChange={(e) => setMessageForm(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="+91XXXXXXXXXX"
                  data-testid="input-phone"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Message Content</label>
                <Textarea
                  value={messageForm.content}
                  onChange={(e) => setMessageForm(prev => ({ ...prev, content: e.target.value }))}
                  placeholder="Enter your message here..."
                  rows={4}
                  data-testid="textarea-message"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowSendDialog(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleSendMessage}
                  disabled={sendMessageMutation.isPending}
                  data-testid="button-send-sms"
                >
                  {sendMessageMutation.isPending ? "Sending..." : "Send SMS"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            Quick Actions
          </CardTitle>
          <CardDescription>
            Send common notifications with one click
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bookings.filter((booking: any) => booking.status === 'active').slice(0, 4).map((booking: any) => (
              <div key={booking.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-semibold">{booking.guestName}</h4>
                    <p className="text-sm text-slate-600">{booking.guestPhone}</p>
                    <p className="text-xs text-slate-500">Check-in: {new Date(booking.checkInDate).toLocaleDateString('en-IN')}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleQuickBookingConfirmation(booking.id)}
                    disabled={sendBookingConfirmationMutation.isPending}
                    data-testid={`button-quick-confirm-${booking.id}`}
                  >
                    {sendBookingConfirmationMutation.isPending ? "Sending..." : "Send Confirmation"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Communication History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Communication History
          </CardTitle>
          <CardDescription>
            View all sent SMS messages and their delivery status
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingCommunications ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : communications.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 text-slate-400" />
              <p>No messages sent yet</p>
              <p className="text-sm">Start communicating with your guests using the Send Message button</p>
            </div>
          ) : (
            <div className="space-y-4">
              {communications.map((comm) => (
                <div key={comm.id} className="border rounded-lg p-4 hover:bg-slate-50">
                  <div className="flex justify-between items-start">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-3">
                        <Badge className={getStatusColor(comm.status)}>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(comm.status)}
                            {comm.status.charAt(0).toUpperCase() + comm.status.slice(1)}
                          </div>
                        </Badge>
                        <span className="text-sm text-slate-600">{comm.messageType.replace('_', ' ')}</span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <div className="flex items-center gap-1 text-slate-600">
                            <User className="h-3 w-3" />
                            <span className="font-medium">{comm.recipientName}</span>
                          </div>
                          <div className="flex items-center gap-1 text-slate-500">
                            <Phone className="h-3 w-3" />
                            {comm.recipientPhone}
                          </div>
                        </div>
                        
                        <div>
                          <div className="flex items-center gap-1 text-slate-600">
                            <Calendar className="h-3 w-3" />
                            {new Date(comm.createdAt).toLocaleDateString('en-IN')}
                          </div>
                          {comm.sentAt && (
                            <div className="text-xs text-slate-500">
                              Sent: {new Date(comm.sentAt).toLocaleString('en-IN')}
                            </div>
                          )}
                        </div>
                        
                        <div className="text-xs text-slate-500">
                          {comm.channel.toUpperCase()} • {comm.recipientType}
                        </div>
                      </div>
                      
                      <div className="bg-slate-50 rounded p-2 text-sm">
                        {comm.messageContent}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}