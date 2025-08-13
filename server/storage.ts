import {
  users,
  properties,
  rooms,
  beds,
  leads,
  bookings,
  payments,
  complaints,
  invoices,
  invoiceItems,
  electricityCharges,
  meterReadings,
  type User,
  type UpsertUser,
  type Property,
  type InsertProperty,
  type Room,
  type InsertRoom,
  type Bed,
  type InsertBed,
  type Lead,
  type InsertLead,
  type Booking,
  type InsertBooking,
  type Payment,
  type InsertPayment,
  type Complaint,
  type InsertComplaint,
  type Invoice,
  type InsertInvoice,
  type InvoiceItem,
  type InsertInvoiceItem,
  type ElectricityCharge,
  type InsertElectricityCharge,
  type MeterReading,
  type InsertMeterReading,
  communications,
  messageTemplates,
  type InsertCommunication,
  type InsertMessageTemplate,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, count } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Property operations
  getProperties(): Promise<Property[]>;
  getProperty(id: string): Promise<Property | undefined>;
  createProperty(property: InsertProperty): Promise<Property>;
  updateProperty(id: string, property: Partial<InsertProperty>): Promise<Property>;
  
  // Room operations
  getRooms(propertyId?: string): Promise<Room[]>;
  getRoom(id: string): Promise<Room | undefined>;
  createRoom(room: InsertRoom): Promise<Room>;
  updateRoom(id: string, room: Partial<InsertRoom>): Promise<Room>;
  getAvailableRooms(propertyId: string): Promise<Room[]>;

  // Bed operations
  getBeds(roomId?: string): Promise<Bed[]>;
  getBed(id: string): Promise<Bed | undefined>;
  createBed(bed: InsertBed): Promise<Bed>;
  updateBed(id: string, bed: Partial<InsertBed>): Promise<Bed>;
  getAvailableBeds(roomId: string): Promise<Bed[]>;

  
  // Lead operations
  getLeads(): Promise<Lead[]>;
  getLead(id: string): Promise<Lead | undefined>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLead(id: string, lead: Partial<InsertLead>): Promise<Lead>;
  getLeadsByStatus(status: string): Promise<Lead[]>;
  
  // Booking operations
  getBookings(): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | undefined>;
  createBooking(booking: InsertBooking): Promise<Booking>;
  updateBooking(id: string, booking: Partial<InsertBooking>): Promise<Booking>;
  getActiveBookings(): Promise<Booking[]>;
  
  // Payment operations
  getPayments(bookingId?: string): Promise<Payment[]>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  getPaymentsByMonth(month: string): Promise<Payment[]>;
  
  // Complaint operations
  getComplaints(): Promise<Complaint[]>;
  getComplaint(id: string): Promise<Complaint | undefined>;
  createComplaint(complaint: InsertComplaint): Promise<Complaint>;
  updateComplaint(id: string, complaint: Partial<InsertComplaint>): Promise<Complaint>;
  getComplaintsByStatus(status: string): Promise<Complaint[]>;
  
  // Electricity charges operations
  getElectricityCharges(): Promise<ElectricityCharge[]>;
  createElectricityCharge(charge: InsertElectricityCharge): Promise<ElectricityCharge>;
  updateElectricityCharge(id: string, charge: Partial<InsertElectricityCharge>): Promise<ElectricityCharge>;
  
  // Meter readings operations
  getMeterReadings(): Promise<MeterReading[]>;
  createMeterReading(reading: InsertMeterReading): Promise<MeterReading>;
  processMeterReading(id: string): Promise<MeterReading | undefined>;
  
  // Dashboard statistics
  getDashboardStats(): Promise<any>;
  
  // Communication operations
  getCommunications(): Promise<any[]>;
  createCommunication(communication: InsertCommunication): Promise<any>;
  updateCommunicationStatus(id: string, status: string): Promise<any>;
  
  // Message template operations
  getMessageTemplates(): Promise<any[]>;
  createMessageTemplate(template: InsertMessageTemplate): Promise<any>;
  updateMessageTemplate(id: string, template: Partial<InsertMessageTemplate>): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  // User operations (mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }
  
  // Property operations
  async getProperties(): Promise<Property[]> {
    return await db.select().from(properties).orderBy(desc(properties.createdAt));
  }

  async getProperty(id: string): Promise<Property | undefined> {
    const [property] = await db.select().from(properties).where(eq(properties.id, id));
    return property;
  }

  async createProperty(property: InsertProperty): Promise<Property> {
    const [newProperty] = await db.insert(properties).values(property).returning();
    return newProperty;
  }

  async updateProperty(id: string, property: Partial<InsertProperty>): Promise<Property> {
    const [updatedProperty] = await db
      .update(properties)
      .set({ ...property, updatedAt: new Date() })
      .where(eq(properties.id, id))
      .returning();
    return updatedProperty;
  }
  
  // Room operations
  async getRooms(propertyId?: string): Promise<Room[]> {
    if (propertyId) {
      return await db.select().from(rooms).where(eq(rooms.propertyId, propertyId));
    }
    return await db.select().from(rooms).orderBy(desc(rooms.createdAt));
  }

  async getRoom(id: string): Promise<Room | undefined> {
    const [room] = await db.select().from(rooms).where(eq(rooms.id, id));
    return room;
  }

  async createRoom(room: InsertRoom): Promise<Room> {
    // Note: Room creation with auto bed generation is now handled in routes.ts
    // This method is kept for backward compatibility
    const [newRoom] = await db.insert(rooms).values(room).returning();
    return newRoom;
  }

  async updateRoom(id: string, room: Partial<InsertRoom>): Promise<Room> {
    const [updatedRoom] = await db
      .update(rooms)
      .set({ ...room, updatedAt: new Date() })
      .where(eq(rooms.id, id))
      .returning();
    return updatedRoom;
  }

  async getAvailableRooms(propertyId: string): Promise<Room[]> {
    return await db
      .select()
      .from(rooms)
      .where(
        and(
          eq(rooms.propertyId, propertyId),
          eq(rooms.isActive, true),
          sql`${rooms.occupiedBeds} < ${rooms.totalBeds}`
        )
      );
  }

  // Bed operations
  async getBeds(roomId?: string): Promise<Bed[]> {
    if (roomId) {
      return await db.select().from(beds).where(eq(beds.roomId, roomId));
    }
    return await db.select().from(beds);
  }

  async getBed(id: string): Promise<Bed | undefined> {
    const [bed] = await db.select().from(beds).where(eq(beds.id, id));
    return bed;
  }

  async createBed(bed: InsertBed): Promise<Bed> {
    const [newBed] = await db.insert(beds).values(bed).returning();
    return newBed;
  }

  async updateBed(id: string, bed: Partial<InsertBed>): Promise<Bed> {
    const [updatedBed] = await db
      .update(beds)
      .set({ ...bed, updatedAt: new Date() })
      .where(eq(beds.id, id))
      .returning();
    return updatedBed;
  }

  async getAvailableBeds(roomId: string): Promise<Bed[]> {
    return await db
      .select()
      .from(beds)
      .where(and(
        eq(beds.roomId, roomId),
        eq(beds.isOccupied, false),
        eq(beds.isActive, true)
      ));
  }

  // Note: initializeBedsForRoom removed - beds are now created automatically during room creation
  
  // Lead operations
  async getLeads(): Promise<Lead[]> {
    return await db.select().from(leads).orderBy(desc(leads.createdAt));
  }

  async getLead(id: string): Promise<Lead | undefined> {
    const [lead] = await db.select().from(leads).where(eq(leads.id, id));
    return lead;
  }

  async createLead(lead: InsertLead): Promise<Lead> {
    const [newLead] = await db.insert(leads).values(lead).returning();
    return newLead;
  }

  async updateLead(id: string, lead: Partial<InsertLead>): Promise<Lead> {
    const [updatedLead] = await db
      .update(leads)
      .set({ ...lead, updatedAt: new Date() })
      .where(eq(leads.id, id))
      .returning();
    return updatedLead;
  }

  async getLeadsByStatus(status: string): Promise<Lead[]> {
    return await db.select().from(leads).where(eq(leads.status, status));
  }
  
  // Booking operations
  async getBookings(): Promise<Booking[]> {
    return await db.select().from(bookings).orderBy(desc(bookings.createdAt));
  }



  async getBooking(id: string): Promise<Booking | undefined> {
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, id));
    return booking;
  }

  async createBooking(booking: InsertBooking): Promise<Booking> {
    const [newBooking] = await db.insert(bookings).values(booking).returning();
    return newBooking;
  }

  async updateBooking(id: string, booking: Partial<InsertBooking>): Promise<Booking> {
    const [updatedBooking] = await db
      .update(bookings)
      .set({ ...booking, updatedAt: new Date() })
      .where(eq(bookings.id, id))
      .returning();
    return updatedBooking;
  }

  async getActiveBookings(): Promise<Booking[]> {
    return await db.select().from(bookings).where(eq(bookings.status, 'active'));
  }
  
  // Payment operations
  async getPayments(bookingId?: string): Promise<Payment[]> {
    if (bookingId) {
      return await db.select().from(payments).where(eq(payments.bookingId, bookingId));
    }
    return await db.select().from(payments).orderBy(desc(payments.createdAt));
  }

  async createPayment(payment: InsertPayment): Promise<Payment> {
    const [newPayment] = await db.insert(payments).values(payment).returning();
    return newPayment;
  }

  async getPaymentsByMonth(month: string): Promise<Payment[]> {
    return await db.select().from(payments).where(eq(payments.paymentMonth, month));
  }
  
  // Complaint operations
  async getComplaints(): Promise<Complaint[]> {
    return await db.select().from(complaints).orderBy(desc(complaints.createdAt));
  }

  async getComplaint(id: string): Promise<Complaint | undefined> {
    const [complaint] = await db.select().from(complaints).where(eq(complaints.id, id));
    return complaint;
  }

  async createComplaint(complaint: InsertComplaint): Promise<Complaint> {
    const [newComplaint] = await db.insert(complaints).values(complaint).returning();
    return newComplaint;
  }

  async updateComplaint(id: string, complaint: Partial<InsertComplaint>): Promise<Complaint> {
    const [updatedComplaint] = await db
      .update(complaints)
      .set({ ...complaint, updatedAt: new Date() })
      .where(eq(complaints.id, id))
      .returning();
    return updatedComplaint;
  }

  async getComplaintsByStatus(status: string): Promise<Complaint[]> {
    return await db.select().from(complaints).where(eq(complaints.status, status));
  }
  
  // Dashboard statistics
  async getDashboardStats(): Promise<any> {
    const [totalProperties] = await db.select({ count: count() }).from(properties);
    const [totalActiveBookings] = await db.select({ count: count() }).from(bookings).where(eq(bookings.status, 'active'));
    const [totalActiveLeads] = await db.select({ count: count() }).from(leads).where(eq(leads.status, 'contact'));
    const [pendingComplaints] = await db.select({ count: count() }).from(complaints).where(eq(complaints.status, 'open'));
    
    // Calculate total beds and occupied beds
    const roomStats = await db
      .select({
        totalBeds: sql<number>`sum(${rooms.totalBeds})`,
        occupiedBeds: sql<number>`sum(${rooms.occupiedBeds})`,
      })
      .from(rooms)
      .where(eq(rooms.isActive, true));

    const totalBeds = roomStats[0]?.totalBeds || 0;
    const occupiedBeds = roomStats[0]?.occupiedBeds || 0;
    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    // Calculate monthly revenue (current month)
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    const monthlyPayments = await db
      .select({
        totalRevenue: sql<number>`sum(${payments.amount})`,
      })
      .from(payments)
      .where(eq(payments.paymentMonth, currentMonth));

    const monthlyRevenue = monthlyPayments[0]?.totalRevenue || 0;

    return {
      totalProperties: totalProperties.count,
      occupancyRate,
      monthlyRevenue: Math.round(monthlyRevenue),
      activeLeads: totalActiveLeads.count,
      pendingComplaints: pendingComplaints.count,
      totalBeds,
      occupiedBeds,
    };
  }

  // Invoice operations
  async createInvoice(invoice: InsertInvoice): Promise<Invoice> {
    const [newInvoice] = await db.insert(invoices).values(invoice).returning();
    return newInvoice;
  }

  async getInvoices(): Promise<Invoice[]> {
    return db.select().from(invoices).orderBy(desc(invoices.createdAt));
  }

  async getInvoicesByProperty(propertyId: string): Promise<Invoice[]> {
    return db.select().from(invoices)
      .where(eq(invoices.propertyId, propertyId))
      .orderBy(desc(invoices.createdAt));
  }

  async getInvoiceById(id: string): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    return invoice;
  }

  async updateInvoiceStatus(id: string, status: string): Promise<Invoice> {
    const updateData: any = { status, updatedAt: new Date() };
    if (status === 'paid') updateData.paidAt = new Date();

    const [updatedInvoice] = await db.update(invoices)
      .set(updateData)
      .where(eq(invoices.id, id))
      .returning();
    return updatedInvoice;
  }

  // Invoice Item operations
  async createInvoiceItem(item: InsertInvoiceItem): Promise<InvoiceItem> {
    const [newItem] = await db.insert(invoiceItems).values(item).returning();
    return newItem;
  }

  async getInvoiceItems(invoiceId: string): Promise<InvoiceItem[]> {
    return db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invoiceId));
  }

  // Electricity Charges operations (duplicates removed)

  // Generate individual customer invoices for a property/month
  async generateCustomerInvoices(propertyId: string, month: string): Promise<Invoice[]> {
    // Check if invoices already exist for this property and month
    const existingInvoices = await db.select().from(invoices)
      .where(and(
        eq(invoices.propertyId, propertyId), 
        eq(invoices.invoiceMonth, month)
      ));

    if (existingInvoices.length > 0) {
      throw new Error(`Invoices for ${month} already exist for this property. Found ${existingInvoices.length} existing invoices.`);
    }

    // Get all active bookings for the property
    const activeBookings = await db.select().from(bookings)
      .where(and(eq(bookings.propertyId, propertyId), eq(bookings.status, 'active')));

    const generatedInvoices: Invoice[] = [];

    for (const booking of activeBookings) {
      const invoice = await this.generateCustomerInvoice(booking, month);
      generatedInvoices.push(invoice);
    }

    return generatedInvoices;
  }

  // Generate individual customer invoice with prorated billing
  async generateCustomerInvoice(booking: Booking, month: string): Promise<Invoice> {
    // Generate invoice number
    const invoiceNumber = `INV-${booking.guestName.replace(/\s+/g, '').toUpperCase()}-${month.replace('-', '')}-${Date.now()}`;
    
    // Calculate due date (15 days from creation)
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 15);

    // Create invoice
    const [invoice] = await db.insert(invoices).values({
      propertyId: booking.propertyId,
      bookingId: booking.id,
      customerName: booking.guestName,
      customerPhone: booking.guestPhone,
      customerEmail: booking.guestEmail,
      invoiceNumber,
      invoiceMonth: month,
      totalAmount: '0', // Will be calculated after adding items
      dueDate,
      status: 'draft',
    }).returning();

    let totalAmount = 0;

    // Calculate prorated billing based on check-in date
    const [year, monthNum] = month.split('-').map(Number);
    const billingPeriodStart = new Date(year, monthNum - 1, 1); // First day of month
    const billingPeriodEnd = new Date(year, monthNum, 0); // Last day of month
    const totalDaysInMonth = billingPeriodEnd.getDate();
    
    // Determine billing start date (check-in date or start of month, whichever is later)
    const checkInDate = new Date(booking.checkInDate);
    const actualBillingStart = checkInDate > billingPeriodStart ? checkInDate : billingPeriodStart;
    
    // Calculate prorated days
    const diffTime = billingPeriodEnd.getTime() - actualBillingStart.getTime();
    const proratedDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // Include both start and end date

    // Calculate prorated rent
    const monthlyRent = parseFloat(booking.monthlyRent.toString());
    const proratedRent = (monthlyRent * proratedDays) / totalDaysInMonth;

    // Add rent item with detailed calculation
    await this.createInvoiceItem({
      invoiceId: invoice.id,
      bookingId: booking.id,
      roomId: booking.roomId,
      itemType: 'rent',
      description: `Monthly Rent - ${booking.guestName}\nBilling Period: ${actualBillingStart.toISOString().split('T')[0]} to ${billingPeriodEnd.toISOString().split('T')[0]}\nCalculation: ₹${monthlyRent} × ${proratedDays} days ÷ ${totalDaysInMonth} total days = ₹${proratedRent.toFixed(2)}`,
      quantity: '1',
      unitRate: monthlyRent.toString(),
      amount: proratedRent.toFixed(2),
      billingPeriodStart: actualBillingStart.toISOString().split('T')[0],
      billingPeriodEnd: billingPeriodEnd.toISOString().split('T')[0],
      proratedDays,
      totalDaysInMonth,
    });
    totalAmount += proratedRent;

    // Get room information to check if electricity is included
    const [roomData] = await db.select().from(rooms).where(eq(rooms.id, booking.roomId));
    
    // Check for manual electricity charges (base AC charges - prorated)
    const electricityCharge = await db.select().from(electricityCharges)
      .where(and(
        eq(electricityCharges.roomId, booking.roomId),
        eq(electricityCharges.bookingId, booking.id),
        eq(electricityCharges.isActive, true)
      ));

    if (electricityCharge.length > 0) {
      const charge = electricityCharge[0];
      let monthlyElectricityAmount = parseFloat(charge.baseElectricityCharge?.toString() || '0');
      
      if (charge.hasAC) {
        monthlyElectricityAmount += parseFloat(charge.acChargePerMonth?.toString() || '0');
      }

      if (monthlyElectricityAmount > 0) {
        // Prorate electricity charges too
        const proratedElectricity = (monthlyElectricityAmount * proratedDays) / totalDaysInMonth;
        
        await this.createInvoiceItem({
          invoiceId: invoice.id,
          bookingId: booking.id,
          roomId: booking.roomId,
          itemType: 'electricity',
          description: `Electricity Charges - ${booking.guestName}${charge.hasAC ? ' (with AC)' : ''}\nBase Electricity: ₹${charge.baseElectricityCharge || 0}${charge.hasAC ? `\nAC Charges: ₹${charge.acChargePerMonth || 0}` : ''}\nTotal Monthly: ₹${monthlyElectricityAmount}\nProrated Calculation: ₹${monthlyElectricityAmount} × ${proratedDays} days ÷ ${totalDaysInMonth} total days = ₹${proratedElectricity.toFixed(2)}`,
          quantity: '1',
          unitRate: monthlyElectricityAmount.toString(),
          amount: proratedElectricity.toFixed(2),
          billingPeriodStart: actualBillingStart.toISOString().split('T')[0],
          billingPeriodEnd: billingPeriodEnd.toISOString().split('T')[0],
          proratedDays,
          totalDaysInMonth,
        });
        totalAmount += proratedElectricity;
      }
    }

    // Add meter reading charges (consumption-based electricity) - Always include if available
    const meterReadingResults = await db.select().from(meterReadings)
      .where(and(
        eq(meterReadings.roomId, booking.roomId),
        eq(meterReadings.readingPeriod, month),
        eq(meterReadings.isProcessed, false)
      ));

    for (const reading of meterReadingResults) {
      const consumptionAmount = parseFloat(reading.totalAmount.toString());
      
      await this.createInvoiceItem({
        invoiceId: invoice.id,
        bookingId: booking.id,
        roomId: booking.roomId,
        meterReadingId: reading.id,
        itemType: 'electricity',
        description: `Meter Consumption - ${booking.guestName}\nMeter Number: ${reading.meterNumber}\nUnits Consumed: ${reading.unitsConsumed} units\nRate per Unit: ₹${reading.ratePerUnit}\nCalculation: ${reading.unitsConsumed} units × ₹${reading.ratePerUnit}/unit = ₹${consumptionAmount.toFixed(2)}`,
        quantity: reading.unitsConsumed.toString(),
        unitRate: reading.ratePerUnit.toString(),
        amount: consumptionAmount.toFixed(2),
        notes: `Meter: ${reading.meterNumber}, Reading Period: ${reading.readingPeriod}`,
      });
      totalAmount += consumptionAmount;

      // Mark meter reading as processed
      await db.update(meterReadings)
        .set({ isProcessed: true })
        .where(eq(meterReadings.id, reading.id));
    }

    // Add automatic electricity charges if room has electricity included but no manual charges exist
    if (roomData && roomData.electricityIncluded && electricityCharge.length === 0 && meterReadingResults.length === 0) {
      // Calculate automatic electricity charges based on room rate
      const roomRate = parseFloat(roomData.electricityRatePerUnit?.toString() || '0');
      
      if (roomRate > 0) {
        // Estimate typical monthly consumption (default 100 units if no meter reading)
        const estimatedUnits = 100; // Default consumption for billing
        const electricityAmount = estimatedUnits * roomRate;
        const proratedElectricity = (electricityAmount * proratedDays) / totalDaysInMonth;
        
        await this.createInvoiceItem({
          invoiceId: invoice.id,
          bookingId: booking.id,
          roomId: booking.roomId,
          itemType: 'electricity',
          description: `Auto Electricity Charges - ${booking.guestName}\nEstimated Monthly Consumption: ${estimatedUnits} units\nRate per Unit: ₹${roomRate}\nTotal Monthly: ₹${electricityAmount}\nProrated Calculation: ₹${electricityAmount} × ${proratedDays} days ÷ ${totalDaysInMonth} total days = ₹${proratedElectricity.toFixed(2)}\n\nNote: This is an estimated charge. Actual consumption will be calculated when meter readings are available.`,
          quantity: estimatedUnits.toString(),
          unitRate: roomRate.toString(),
          amount: proratedElectricity.toFixed(2),
          billingPeriodStart: actualBillingStart.toISOString().split('T')[0],
          billingPeriodEnd: billingPeriodEnd.toISOString().split('T')[0],
          proratedDays,
          totalDaysInMonth,
        });
        totalAmount += proratedElectricity;
      }
    }

    // Update invoice total
    const [updatedInvoice] = await db.update(invoices)
      .set({ totalAmount: totalAmount.toString() })
      .where(eq(invoices.id, invoice.id))
      .returning();

    return updatedInvoice;
  }

  // Invoice preview without creating actual invoices
  async previewCustomerInvoices(propertyId: string, month: string): Promise<any> {
    // Get all active bookings for the property
    const activeBookings = await db.select().from(bookings)
      .where(and(eq(bookings.propertyId, propertyId), eq(bookings.status, 'active')));

    const previews = [];

    for (const booking of activeBookings) {
      const preview = await this.previewCustomerInvoice(booking, month);
      previews.push(preview);
    }

    return {
      property: await this.getProperty(propertyId),
      month,
      totalCustomers: previews.length,
      previews,
      grandTotal: previews.reduce((sum, p) => sum + p.totalAmount, 0)
    };
  }

  // Preview individual customer invoice without creating it
  async previewCustomerInvoice(booking: Booking, month: string): Promise<any> {
    // Calculate prorated billing based on check-in date
    const [year, monthNum] = month.split('-').map(Number);
    const billingPeriodStart = new Date(year, monthNum - 1, 1);
    const billingPeriodEnd = new Date(year, monthNum, 0);
    const totalDaysInMonth = billingPeriodEnd.getDate();
    
    const checkInDate = new Date(booking.checkInDate);
    const actualBillingStart = checkInDate > billingPeriodStart ? checkInDate : billingPeriodStart;
    
    const diffTime = billingPeriodEnd.getTime() - actualBillingStart.getTime();
    const proratedDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    // Calculate prorated rent
    const monthlyRent = parseFloat(booking.monthlyRent.toString());
    const proratedRent = (monthlyRent * proratedDays) / totalDaysInMonth;

    const items = [];
    let totalAmount = proratedRent;

    // Rent item
    items.push({
      itemType: 'rent',
      description: `Rent for ${booking.guestName} (${proratedDays}/${totalDaysInMonth} days)`,
      quantity: 1,
      unitRate: monthlyRent,
      amount: proratedRent,
      proratedDays,
      totalDaysInMonth
    });

    // Check for electricity charges
    const electricityCharge = await db.select().from(electricityCharges)
      .where(and(
        eq(electricityCharges.roomId, booking.roomId),
        eq(electricityCharges.bookingId, booking.id),
        eq(electricityCharges.isActive, true)
      ));

    if (electricityCharge.length > 0) {
      const charge = electricityCharge[0];
      let monthlyElectricityAmount = parseFloat(charge.baseElectricityCharge?.toString() || '0');
      
      if (charge.hasAC) {
        monthlyElectricityAmount += parseFloat(charge.acChargePerMonth?.toString() || '0');
      }

      if (monthlyElectricityAmount > 0) {
        const proratedElectricity = (monthlyElectricityAmount * proratedDays) / totalDaysInMonth;
        
        items.push({
          itemType: 'electricity',
          description: `Base electricity charges for ${booking.guestName}${charge.hasAC ? ' (with AC)' : ''} (${proratedDays}/${totalDaysInMonth} days)`,
          quantity: 1,
          unitRate: monthlyElectricityAmount,
          amount: proratedElectricity,
          proratedDays,
          totalDaysInMonth
        });
        totalAmount += proratedElectricity;
      }
    }

    // Check for meter reading charges
    const meterReadingsData = await db.select().from(meterReadings)
      .where(and(
        eq(meterReadings.roomId, booking.roomId),
        eq(meterReadings.readingPeriod, month),
        eq(meterReadings.isProcessed, false)
      ));

    for (const reading of meterReadingsData) {
      const consumptionAmount = parseFloat(reading.totalAmount.toString());
      
      items.push({
        itemType: 'electricity',
        description: `Meter consumption charges for ${booking.guestName} (${reading.unitsConsumed} units @ ₹${reading.ratePerUnit}/unit)`,
        quantity: parseFloat(reading.unitsConsumed.toString()),
        unitRate: parseFloat(reading.ratePerUnit.toString()),
        amount: consumptionAmount,
        meterNumber: reading.meterNumber
      });
      totalAmount += consumptionAmount;
    }

    return {
      customer: {
        name: booking.guestName,
        phone: booking.guestPhone,
        email: booking.guestEmail,
        roomId: booking.roomId,
        checkInDate: booking.checkInDate
      },
      billingPeriod: {
        start: actualBillingStart.toISOString().split('T')[0],
        end: billingPeriodEnd.toISOString().split('T')[0],
        proratedDays,
        totalDaysInMonth
      },
      items,
      totalAmount: parseFloat(totalAmount.toFixed(2))
    };
  }

  // Electricity charges operations
  async getElectricityCharges(): Promise<ElectricityCharge[]> {
    return await db.select().from(electricityCharges).orderBy(desc(electricityCharges.createdAt));
  }

  async createElectricityCharge(charge: InsertElectricityCharge): Promise<ElectricityCharge> {
    const [newCharge] = await db.insert(electricityCharges).values(charge).returning();
    return newCharge;
  }

  async getElectricityChargesByRoom(roomId: string): Promise<ElectricityCharge[]> {
    return db.select().from(electricityCharges)
      .where(and(eq(electricityCharges.roomId, roomId), eq(electricityCharges.isActive, true)));
  }

  async updateElectricityCharge(id: string, charge: Partial<InsertElectricityCharge>): Promise<ElectricityCharge> {
    const [updatedCharge] = await db
      .update(electricityCharges)
      .set({ ...charge, updatedAt: new Date() })
      .where(eq(electricityCharges.id, id))
      .returning();
    return updatedCharge;
  }

  // Meter readings operations
  async getMeterReadings(): Promise<MeterReading[]> {
    return await db.select().from(meterReadings).orderBy(desc(meterReadings.createdAt));
  }

  async createMeterReading(reading: InsertMeterReading): Promise<MeterReading> {
    const [newReading] = await db.insert(meterReadings).values(reading).returning();
    return newReading;
  }

  async processMeterReading(id: string): Promise<MeterReading | undefined> {
    const [processedReading] = await db
      .update(meterReadings)
      .set({ isProcessed: true })
      .where(eq(meterReadings.id, id))
      .returning();
    return processedReading;
  }

  // Communication operations
  async getCommunications(): Promise<any[]> {
    return await db.select().from(communications).orderBy(desc(communications.createdAt));
  }

  async createCommunication(communication: InsertCommunication): Promise<any> {
    const [newCommunication] = await db.insert(communications).values(communication).returning();
    return newCommunication;
  }

  async updateCommunicationStatus(id: string, status: string): Promise<any> {
    const [updatedCommunication] = await db
      .update(communications)
      .set({ status, updatedAt: new Date() })
      .where(eq(communications.id, id))
      .returning();
    return updatedCommunication;
  }

  // Message template operations
  async getMessageTemplates(): Promise<any[]> {
    return await db.select().from(messageTemplates).orderBy(desc(messageTemplates.createdAt));
  }

  async createMessageTemplate(template: InsertMessageTemplate): Promise<any> {
    const [newTemplate] = await db.insert(messageTemplates).values(template).returning();
    return newTemplate;
  }

  async updateMessageTemplate(id: string, template: Partial<InsertMessageTemplate>): Promise<any> {
    const [updatedTemplate] = await db
      .update(messageTemplates)
      .set({ ...template, updatedAt: new Date() })
      .where(eq(messageTemplates.id, id))
      .returning();
    return updatedTemplate;
  }
}

export const storage = new DatabaseStorage();
