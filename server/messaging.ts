import twilio from 'twilio';
import { db } from "./db";
import { communications, messageTemplates, bookings, leads, users } from "@shared/schema";
import { eq, and, isNull } from "drizzle-orm";
import type { InsertCommunication } from "@shared/schema";

// Twilio client initialization
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

export interface MessageRecipient {
  id: string;
  name: string;
  phone: string;
  type: 'customer' | 'lead' | 'staff';
}

export interface MessageOptions {
  template?: string;
  variables?: Record<string, string>;
  scheduledFor?: Date;
  channel?: 'whatsapp' | 'sms' | 'auto';
}

export class MessagingService {
  private whatsappNumber = process.env.TWILIO_WHATSAPP_NUMBER || '+14155238886';
  private smsNumber = process.env.TWILIO_SMS_NUMBER;

  /**
   * Send a message to a recipient
   */
  async sendMessage(
    recipient: MessageRecipient,
    messageType: string,
    content: string,
    options: MessageOptions = {}
  ): Promise<boolean> {
    try {
      const { template, variables = {}, scheduledFor, channel = 'auto' } = options;
      
      // If scheduled, save for later sending
      if (scheduledFor && scheduledFor > new Date()) {
        await this.scheduleMessage(recipient, messageType, content, options);
        return true;
      }

      // Process template if provided
      let processedContent = content;
      if (template) {
        const templateData = await this.getTemplate(template);
        if (templateData) {
          processedContent = this.processTemplate(templateData.templateContent, variables);
        }
      } else {
        processedContent = this.processTemplate(content, variables);
      }

      // Log communication attempt
      const [communication] = await db.insert(communications).values({
        recipientType: recipient.type,
        recipientId: recipient.id,
        recipientPhone: recipient.phone,
        recipientName: recipient.name,
        messageType,
        messageContent: processedContent,
        templateUsed: template,
        channel: channel === 'auto' ? 'whatsapp' : channel,
        status: 'pending',
      }).returning();

      // Determine channel and send
      let success = false;
      let externalId = '';
      let finalChannel = channel;

      if (channel === 'whatsapp' || channel === 'auto') {
        try {
          const result = await this.sendWhatsAppMessage(recipient.phone, processedContent);
          success = true;
          externalId = result.sid;
          finalChannel = 'whatsapp';
        } catch (error) {
          console.warn('WhatsApp failed, falling back to SMS:', error);
          if (channel === 'auto') {
            const result = await this.sendSMSMessage(recipient.phone, processedContent);
            success = true;
            externalId = result.sid;
            finalChannel = 'sms';
          }
        }
      } else if (channel === 'sms') {
        const result = await this.sendSMSMessage(recipient.phone, processedContent);
        success = true;
        externalId = result.sid;
      }

      // Update communication log
      await db.update(communications)
        .set({
          status: success ? 'sent' : 'failed',
          externalMessageId: externalId,
          sentAt: success ? new Date() : undefined,
          channel: finalChannel,
          updatedAt: new Date(),
        })
        .where(eq(communications.id, communication.id));

      return success;
    } catch (error) {
      console.error('Failed to send message:', error);
      return false;
    }
  }

  /**
   * Send WhatsApp message
   */
  private async sendWhatsAppMessage(to: string, body: string) {
    return await twilioClient.messages.create({
      from: `whatsapp:${this.whatsappNumber}`,
      to: `whatsapp:${to}`,
      body,
    });
  }

  /**
   * Send SMS message
   */
  private async sendSMSMessage(to: string, body: string) {
    if (!this.smsNumber) {
      throw new Error('SMS number not configured');
    }
    
    return await twilioClient.messages.create({
      from: this.smsNumber,
      to,
      body,
    });
  }

  /**
   * Process template with variables
   */
  private processTemplate(template: string, variables: Record<string, string>): string {
    let processed = template;
    for (const [key, value] of Object.entries(variables)) {
      const placeholder = new RegExp(`{{${key}}}`, 'g');
      processed = processed.replace(placeholder, value);
    }
    return processed;
  }

  /**
   * Get message template
   */
  private async getTemplate(templateName: string) {
    const [template] = await db.select()
      .from(messageTemplates)
      .where(and(
        eq(messageTemplates.name, templateName),
        eq(messageTemplates.isActive, true)
      ));
    return template;
  }

  /**
   * Schedule a message for later sending
   */
  private async scheduleMessage(
    recipient: MessageRecipient,
    messageType: string,
    content: string,
    options: MessageOptions
  ) {
    await db.insert(communications).values({
      recipientType: recipient.type,
      recipientId: recipient.id,
      recipientPhone: recipient.phone,
      recipientName: recipient.name,
      messageType,
      messageContent: content,
      templateUsed: options.template,
      channel: options.channel === 'auto' ? 'whatsapp' : options.channel || 'whatsapp',
      status: 'pending',
      scheduledFor: options.scheduledFor,
    });
  }

  /**
   * Send booking confirmation
   */
  async sendBookingConfirmation(bookingId: string): Promise<boolean> {
    try {
      const [booking] = await db.select()
        .from(bookings)
        .where(eq(bookings.id, bookingId));

      if (!booking) {
        throw new Error('Booking not found');
      }

      const recipient: MessageRecipient = {
        id: booking.id,
        name: booking.guestName,
        phone: booking.guestPhone,
        type: 'customer'
      };

      const variables = {
        guestName: booking.guestName,
        checkInDate: new Date(booking.checkInDate).toLocaleDateString('en-IN'),
        monthlyRent: `₹${booking.monthlyRent}`,
        propertyName: 'Your Hostel', // TODO: Get from property
      };

      return await this.sendMessage(
        recipient,
        'booking_confirmation',
        'Hello {{guestName}}! Your booking is confirmed. Check-in date: {{checkInDate}}. Monthly rent: {{monthlyRent}}. Welcome to {{propertyName}}!',
        { template: 'booking_confirmation', variables }
      );
    } catch (error) {
      console.error('Failed to send booking confirmation:', error);
      return false;
    }
  }

  /**
   * Send payment reminder
   */
  async sendPaymentReminder(bookingId: string, amount: number, dueDate: Date): Promise<boolean> {
    try {
      const [booking] = await db.select()
        .from(bookings)
        .where(eq(bookings.id, bookingId));

      if (!booking) {
        throw new Error('Booking not found');
      }

      const recipient: MessageRecipient = {
        id: booking.id,
        name: booking.guestName,
        phone: booking.guestPhone,
        type: 'customer'
      };

      const variables = {
        guestName: booking.guestName,
        amount: `₹${amount}`,
        dueDate: dueDate.toLocaleDateString('en-IN'),
      };

      return await this.sendMessage(
        recipient,
        'payment_reminder',
        'Hi {{guestName}}, friendly reminder: Payment of {{amount}} is due on {{dueDate}}. Please make the payment to avoid any inconvenience.',
        { template: 'payment_reminder', variables }
      );
    } catch (error) {
      console.error('Failed to send payment reminder:', error);
      return false;
    }
  }

  /**
   * Send check-in reminder
   */
  async sendCheckInReminder(bookingId: string): Promise<boolean> {
    try {
      const [booking] = await db.select()
        .from(bookings)
        .where(eq(bookings.id, bookingId));

      if (!booking) {
        throw new Error('Booking not found');
      }

      const checkInDate = new Date(booking.checkInDate);
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Only send if check-in is tomorrow
      if (checkInDate.toDateString() !== tomorrow.toDateString()) {
        return false;
      }

      const recipient: MessageRecipient = {
        id: booking.id,
        name: booking.guestName,
        phone: booking.guestPhone,
        type: 'customer'
      };

      const variables = {
        guestName: booking.guestName,
        checkInDate: checkInDate.toLocaleDateString('en-IN'),
        checkInTime: '12:00 PM', // Default check-in time
      };

      return await this.sendMessage(
        recipient,
        'check_in_reminder',
        'Hi {{guestName}}! Your check-in is tomorrow ({{checkInDate}}) at {{checkInTime}}. Please bring your ID proof and be on time. Looking forward to welcoming you!',
        { template: 'check_in_reminder', variables }
      );
    } catch (error) {
      console.error('Failed to send check-in reminder:', error);
      return false;
    }
  }

  /**
   * Send invoice notification
   */
  async sendInvoiceNotification(invoiceId: string): Promise<boolean> {
    try {
      // TODO: Implement when invoice integration is ready
      console.log('Invoice notification will be implemented with invoice integration');
      return true;
    } catch (error) {
      console.error('Failed to send invoice notification:', error);
      return false;
    }
  }

  /**
   * Send bulk message to multiple recipients
   */
  async sendBulkMessage(
    recipients: MessageRecipient[],
    messageType: string,
    content: string,
    options: MessageOptions = {}
  ): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;

    for (const recipient of recipients) {
      try {
        const result = await this.sendMessage(recipient, messageType, content, options);
        if (result) {
          success++;
        } else {
          failed++;
        }
        // Add small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        console.error(`Failed to send message to ${recipient.name}:`, error);
        failed++;
      }
    }

    return { success, failed };
  }

  /**
   * Process scheduled messages
   */
  async processScheduledMessages(): Promise<void> {
    try {
      const now = new Date();
      const scheduledMessages = await db.select()
        .from(communications)
        .where(and(
          eq(communications.status, 'pending'),
          isNull(communications.sentAt)
        ));

      for (const message of scheduledMessages) {
        if (message.scheduledFor && message.scheduledFor <= now) {
          const recipient: MessageRecipient = {
            id: message.recipientId,
            name: message.recipientName,
            phone: message.recipientPhone,
            type: message.recipientType as 'customer' | 'lead' | 'staff'
          };

          await this.sendMessage(
            recipient,
            message.messageType,
            message.messageContent,
            { channel: message.channel as 'whatsapp' | 'sms' }
          );
        }
      }
    } catch (error) {
      console.error('Failed to process scheduled messages:', error);
    }
  }

  /**
   * Update message status from webhook
   */
  async updateMessageStatus(
    externalMessageId: string,
    status: string,
    timestamp?: Date
  ): Promise<void> {
    try {
      const updateData: any = { status, updatedAt: new Date() };
      
      if (status === 'delivered') {
        updateData.deliveredAt = timestamp || new Date();
      } else if (status === 'read') {
        updateData.readAt = timestamp || new Date();
      }

      await db.update(communications)
        .set(updateData)
        .where(eq(communications.externalMessageId, externalMessageId));
    } catch (error) {
      console.error('Failed to update message status:', error);
    }
  }

  /**
   * Get communication history for a recipient
   */
  async getCommunicationHistory(recipientId: string, recipientType: string) {
    return await db.select()
      .from(communications)
      .where(and(
        eq(communications.recipientId, recipientId),
        eq(communications.recipientType, recipientType)
      ))
      .orderBy(communications.createdAt);
  }
}

export const messagingService = new MessagingService();