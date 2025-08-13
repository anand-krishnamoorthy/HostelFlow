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
  initializeBedsForRoom(roomId: string, totalBeds: number): Promise<Bed[]>;
  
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

  async getBookingsWithDetails(): Promise<any[]> {
    return await db
      .select({
        id: bookings.id,
        guestName: bookings.guestName,
        guestPhone: bookings.guestPhone,
        guestEmail: bookings.guestEmail,
        guestAddress: bookings.guestAddress,
        permanentAddress: bookings.permanentAddress,
        emergencyContactName: bookings.emergencyContactName,
        emergencyContactPhone: bookings.emergencyContactPhone,
        idProofType: bookings.idProofType,
        idProofNumber: bookings.idProofNumber,
        checkInDate: bookings.checkInDate,
        checkOutDate: bookings.checkOutDate,
        monthlyRent: bookings.monthlyRent,
        securityDeposit: bookings.securityDeposit,
        advanceAmount: bookings.advanceAmount,
        status: bookings.status,
        propertyId: bookings.propertyId,
        roomId: bookings.roomId,
        bedId: bookings.bedId,
        createdAt: bookings.createdAt,
        updatedAt: bookings.updatedAt,
        // Property details
        propertyName: properties.propertyName,
        propertyLocation: properties.location,
        // Room details
        roomNumber: rooms.roomNumber,
        roomType: rooms.roomType,
        // Bed details
        bedNumber: beds.bedNumber,
      })
      .from(bookings)
      .leftJoin(properties, eq(bookings.propertyId, properties.id))
      .leftJoin(rooms, eq(bookings.roomId, rooms.id))
      .leftJoin(beds, eq(bookings.bedId, beds.id))
      .orderBy(desc(bookings.createdAt));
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

  // Generate monthly invoice for a property
  async generateMonthlyInvoice(propertyId: string, month: string): Promise<Invoice> {
    // Get all active bookings for the property
    const activeBookings = await db.select().from(bookings)
      .where(and(eq(bookings.propertyId, propertyId), eq(bookings.status, 'active')));

    // Generate invoice number
    const invoiceNumber = `INV-${month.replace('-', '')}-${Date.now()}`;
    
    // Calculate due date (15 days from creation)
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 15);

    // Create invoice
    const [invoice] = await db.insert(invoices).values({
      propertyId,
      invoiceNumber,
      invoiceMonth: month,
      totalAmount: '0', // Will be calculated after adding items
      dueDate,
      status: 'draft',
    }).returning();

    let totalAmount = 0;

    // Add rent charges for each booking
    for (const booking of activeBookings) {
      const rentItem = await this.createInvoiceItem({
        invoiceId: invoice.id,
        bookingId: booking.id,
        roomId: booking.roomId,
        itemType: 'rent',
        description: `Monthly rent for ${booking.guestName}`,
        quantity: '1',
        unitRate: booking.monthlyRent.toString(),
        amount: booking.monthlyRent.toString(),
      });
      totalAmount += parseFloat(booking.monthlyRent.toString());

      // Check for electricity charges
      const electricityCharge = await db.select().from(electricityCharges)
        .where(and(
          eq(electricityCharges.roomId, booking.roomId),
          eq(electricityCharges.bookingId, booking.id),
          eq(electricityCharges.isActive, true)
        ));

      if (electricityCharge.length > 0) {
        const charge = electricityCharge[0];
        let electricityAmount = parseFloat(charge.baseElectricityCharge?.toString() || '0');
        
        if (charge.hasAC) {
          electricityAmount += parseFloat(charge.acChargePerMonth?.toString() || '0');
        }

        if (electricityAmount > 0) {
          await this.createInvoiceItem({
            invoiceId: invoice.id,
            bookingId: booking.id,
            roomId: booking.roomId,
            itemType: 'electricity',
            description: `Electricity charges for ${booking.guestName}${charge.hasAC ? ' (with AC)' : ''}`,
            quantity: '1',
            unitRate: electricityAmount.toString(),
            amount: electricityAmount.toString(),
          });
          totalAmount += electricityAmount;
        }
      }
    }

    // Update invoice total
    const [updatedInvoice] = await db.update(invoices)
      .set({ totalAmount: totalAmount.toString() })
      .where(eq(invoices.id, invoice.id))
      .returning();

    return updatedInvoice;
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
}

export const storage = new DatabaseStorage();
