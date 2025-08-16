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
  bedTransfers,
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
  type BedTransfer,
  type InsertBedTransfer,
  communications,
  messageTemplates,
  type InsertCommunication,
  type InsertMessageTemplate,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, sql, count, ilike, isNull } from "drizzle-orm";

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
  getVacantRooms(propertyId?: string): Promise<any[]>;

  // Bed operations
  getBeds(roomId?: string): Promise<Bed[]>;
  getBed(id: string): Promise<Bed | undefined>;
  createBed(bed: InsertBed): Promise<Bed>;
  updateBed(id: string, bed: Partial<InsertBed>): Promise<Bed>;
  getAvailableBeds(roomId: string): Promise<Bed[]>;
  getVacantBeds(propertyId?: string): Promise<any[]>;
  getBedsWithDetails(): Promise<any[]>;

  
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
  getActiveBookings(): Promise<any[]>;
  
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

  // Bed transfer operations
  getBedTransfers(bookingId?: string): Promise<BedTransfer[]>;
  createBedTransfer(transfer: InsertBedTransfer): Promise<BedTransfer>;
  getAvailableBedsForTransfer(currentBedId: string, propertyId: string): Promise<any[]>;
  processGuestBedTransfer(transferData: {
    bookingId: string;
    fromBedId: string;
    toBedId: string;
    transferDate: string;
    reason?: string;
    transferredBy?: string;
  }): Promise<BedTransfer>;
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

  async getVacantRooms(propertyId?: string): Promise<any[]> {
    // Get all rooms with actual bed occupancy data
    const occupancySubquery = db
      .select({
        roomId: beds.roomId,
        occupiedBedsCount: sql<number>`count(case when ${beds.isOccupied} = true then 1 end)`.as('occupied_beds_count')
      })
      .from(beds)
      .where(eq(beds.isActive, true))
      .groupBy(beds.roomId)
      .as('occupancy');

    let whereConditions;
    if (propertyId) {
      whereConditions = and(eq(rooms.isActive, true), eq(rooms.propertyId, propertyId));
    } else {
      whereConditions = eq(rooms.isActive, true);
    }

    const roomsWithOccupancy = await db
      .select({
        id: rooms.id,
        propertyId: rooms.propertyId,
        roomNumber: rooms.roomNumber,
        roomType: rooms.roomType,
        floor: rooms.floor,
        totalBeds: rooms.totalBeds,
        occupiedBeds: sql<number>`coalesce(${occupancySubquery.occupiedBedsCount}, 0)`.as('occupied_beds'),
        availableBeds: sql<number>`${rooms.totalBeds} - coalesce(${occupancySubquery.occupiedBedsCount}, 0)`.as('available_beds'),
        monthlyRent: rooms.monthlyRent,
        dayRent: rooms.dayRent,
        securityDeposit: rooms.securityDeposit,
        amenities: rooms.amenities,
        isActive: rooms.isActive,
        propertyName: properties.name,
        propertyAddress: properties.address
      })
      .from(rooms)
      .leftJoin(properties, eq(rooms.propertyId, properties.id))
      .leftJoin(occupancySubquery, eq(rooms.id, occupancySubquery.roomId))
      .where(whereConditions)
      .orderBy(properties.name, rooms.roomNumber);

    // Filter only rooms that have available beds
    return roomsWithOccupancy.filter(room => 
      (room.totalBeds - (room.occupiedBeds || 0)) > 0
    );
  }

  async getVacantBeds(propertyId?: string): Promise<any[]> {
    let whereConditions = and(
      eq(beds.isOccupied, false),
      eq(beds.isActive, true),
      eq(rooms.isActive, true)
    );

    if (propertyId) {
      whereConditions = and(
        eq(beds.isOccupied, false),
        eq(beds.isActive, true),
        eq(rooms.isActive, true),
        eq(rooms.propertyId, propertyId)
      );
    }

    return await db
      .select({
        id: beds.id,
        roomId: beds.roomId,
        bedNumber: beds.bedNumber,
        isOccupied: beds.isOccupied,
        isActive: beds.isActive,
        roomNumber: rooms.roomNumber,
        roomType: rooms.roomType,
        monthlyRent: rooms.monthlyRent,
        securityDeposit: rooms.securityDeposit,
        propertyId: rooms.propertyId,
        propertyName: properties.name,
        propertyAddress: properties.address
      })
      .from(beds)
      .leftJoin(rooms, eq(beds.roomId, rooms.id))
      .leftJoin(properties, eq(rooms.propertyId, properties.id))
      .where(whereConditions)
      .orderBy(properties.name, rooms.roomNumber, beds.bedNumber);
  }

  async getBedsWithDetails(): Promise<any[]> {
    return await db
      .select({
        id: beds.id,
        roomId: beds.roomId,
        bedNumber: beds.bedNumber,
        isOccupied: beds.isOccupied,
        isActive: beds.isActive,
        createdAt: beds.createdAt,
        updatedAt: beds.updatedAt,
        roomNumber: rooms.roomNumber,
        roomType: rooms.roomType,
        monthlyRent: rooms.monthlyRent,
        securityDeposit: rooms.securityDeposit,
        propertyId: rooms.propertyId,
        propertyName: properties.name,
        propertyAddress: properties.address,
        propertyCity: properties.city
      })
      .from(beds)
      .leftJoin(rooms, eq(beds.roomId, rooms.id))
      .leftJoin(properties, eq(rooms.propertyId, properties.id))
      .orderBy(properties.name, rooms.roomNumber, beds.bedNumber);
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

  async getActiveBookings(): Promise<any[]> {
    return await db.select({
      id: bookings.id,
      propertyId: bookings.propertyId,
      roomId: bookings.roomId,
      bedId: bookings.bedId,
      guestName: bookings.guestName,
      guestPhone: bookings.guestPhone,
      guestEmail: bookings.guestEmail,
      checkInDate: bookings.checkInDate,
      checkOutDate: bookings.checkOutDate,
      monthlyRent: bookings.monthlyRent,
      securityDeposit: bookings.securityDeposit,
      status: bookings.status,
      dayRent: bookings.dayRent,
      createdAt: bookings.createdAt,
      updatedAt: bookings.updatedAt,
      propertyName: properties.name,
      roomNumber: rooms.roomNumber,
    })
    .from(bookings)
    .leftJoin(properties, eq(bookings.propertyId, properties.id))
    .leftJoin(rooms, eq(bookings.roomId, rooms.id))
    .where(eq(bookings.status, 'active'));
  }
  
  // Payment operations
  async getPayments(bookingId?: string): Promise<Payment[]> {
    if (bookingId) {
      return await db.select().from(payments).where(eq(payments.bookingId, bookingId));
    }
    return await db.select().from(payments).orderBy(desc(payments.createdAt));
  }

  async getPaymentsByInvoice(invoiceId: string): Promise<Payment[]> {
    return await db.select().from(payments)
      .where(eq(payments.invoiceId, invoiceId))
      .orderBy(desc(payments.createdAt));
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
    
    // Calculate total beds based on actual bed records
    const [totalBedsResult] = await db.select({ count: count() }).from(beds).where(eq(beds.isActive, true));
    const totalBeds = totalBedsResult.count;
    
    // Calculate occupied beds based on active bookings
    const [occupiedBedsResult] = await db.select({ count: count() }).from(bookings).where(eq(bookings.status, 'active'));
    const occupiedBeds = occupiedBedsResult.count;
    
    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    // Calculate total rent of all beds across all properties
    const totalRentResult = await db
      .select({
        totalRent: sql<number>`sum(${rooms.monthlyRent})`,
      })
      .from(rooms)
      .where(eq(rooms.isActive, true));

    const totalRent = totalRentResult[0]?.totalRent || 0;

    // Calculate vacant beds and rent across all properties
    const vacantBeds = totalBeds - occupiedBeds;
    
    // Calculate vacant rent (potential lost revenue from unoccupied beds)
    const allRooms = await db.select().from(rooms).where(eq(rooms.isActive, true));
    let totalVacantRent = 0;
    
    for (const room of allRooms) {
      const [roomOccupiedBedsResult] = await db
        .select({ count: count() })
        .from(bookings)
        .innerJoin(beds, eq(bookings.bedId, beds.id))
        .where(and(
          eq(beds.roomId, room.id),
          eq(bookings.status, 'active')
        ));
      
      const roomOccupiedBeds = roomOccupiedBedsResult.count;
      const roomVacantBeds = room.totalBeds - roomOccupiedBeds;
      
      // Calculate per-bed rent (room rent divided by total beds in room)
      const perBedRent = parseFloat(room.monthlyRent.toString()) / room.totalBeds;
      totalVacantRent += perBedRent * roomVacantBeds;
    }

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
      vacantBeds,
      totalRent: Math.round(totalRent),
      vacantRent: Math.round(totalVacantRent),
    };
  }

  // Get property statistics with occupancy and total rent
  async getPropertyStats(): Promise<any[]> {
    const propertiesData = await db.select().from(properties);
    
    const propertyStats = await Promise.all(propertiesData.map(async (property) => {
      // Get total beds for this property
      const [totalBedsResult] = await db
        .select({ count: count() })
        .from(beds)
        .innerJoin(rooms, eq(beds.roomId, rooms.id))
        .where(and(
          eq(rooms.propertyId, property.id),
          eq(beds.isActive, true)
        ));
      
      const totalBeds = totalBedsResult.count;
      
      // Get occupied beds for this property (based on active bookings)
      const [occupiedBedsResult] = await db
        .select({ count: count() })
        .from(bookings)
        .innerJoin(beds, eq(bookings.bedId, beds.id))
        .innerJoin(rooms, eq(beds.roomId, rooms.id))
        .where(and(
          eq(rooms.propertyId, property.id),
          eq(bookings.status, 'active')
        ));
      
      const occupiedBeds = occupiedBedsResult.count;
      const vacantBeds = totalBeds - occupiedBeds;
      const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
      
      // Calculate total rent for this property (sum of all room rents)
      const totalRentResult = await db
        .select({
          totalRent: sql<number>`sum(${rooms.monthlyRent})`,
        })
        .from(rooms)
        .where(and(
          eq(rooms.propertyId, property.id),
          eq(rooms.isActive, true)
        ));
      
      const totalRent = totalRentResult[0]?.totalRent || 0;
      
      // Calculate vacant rent (rent from unoccupied rooms)
      // Get all rooms for this property and calculate rent for vacant beds
      const propertyRooms = await db
        .select()
        .from(rooms)
        .where(and(
          eq(rooms.propertyId, property.id),
          eq(rooms.isActive, true)
        ));
      
      let vacantRent = 0;
      for (const room of propertyRooms) {
        // Get occupied beds count for this room
        const [roomOccupiedBedsResult] = await db
          .select({ count: count() })
          .from(bookings)
          .innerJoin(beds, eq(bookings.bedId, beds.id))
          .where(and(
            eq(beds.roomId, room.id),
            eq(bookings.status, 'active')
          ));
        
        const roomOccupiedBeds = roomOccupiedBedsResult.count;
        const roomVacantBeds = room.totalBeds - roomOccupiedBeds;
        
        // Calculate per-bed rent (room rent divided by total beds in room)
        const perBedRent = parseFloat(room.monthlyRent.toString()) / room.totalBeds;
        vacantRent += perBedRent * roomVacantBeds;
      }
      
      return {
        ...property,
        totalBeds,
        occupiedBeds,
        vacantBeds,
        occupancyRate,
        totalRent: Math.round(totalRent),
        vacantRent: Math.round(vacantRent),
      };
    }));
    
    return propertyStats;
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

  async getInvoicesByPhone(phone: string): Promise<Invoice[]> {
    return db.select().from(invoices)
      .where(eq(invoices.customerPhone, phone))
      .orderBy(desc(invoices.createdAt));
  }

  async getInvoicesByName(name: string): Promise<Invoice[]> {
    return db.select().from(invoices)
      .where(ilike(invoices.customerName, `%${name}%`))
      .orderBy(desc(invoices.createdAt));
  }

  async getInvoicesByPropertyWithSearch(propertyId: string, searchTerm?: string): Promise<Invoice[]> {
    if (searchTerm) {
      return db.select().from(invoices)
        .where(
          and(
            eq(invoices.propertyId, propertyId),
            or(
              ilike(invoices.customerName, `%${searchTerm}%`),
              ilike(invoices.customerPhone, `%${searchTerm}%`),
              ilike(invoices.invoiceNumber, `%${searchTerm}%`)
            )
          )
        )
        .orderBy(desc(invoices.createdAt));
    }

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

  // Create manual invoice for a specific guest and month
  async createManualInvoice(bookingId: string, month: string): Promise<Invoice> {
    // Get booking details
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId));
    if (!booking) {
      throw new Error('Booking not found');
    }

    // Check if manual invoice already exists for this booking and month
    const existingManualInvoice = await db.select().from(invoices)
      .where(and(
        eq(invoices.bookingId, bookingId),
        eq(invoices.invoiceMonth, month),
        eq(invoices.isManualCollection, true)
      ));

    if (existingManualInvoice.length > 0) {
      return existingManualInvoice[0]; // Return existing invoice
    }

    // Generate invoice using the existing logic but mark as manual
    const invoice = await this.generateCustomerInvoice(booking, month);
    
    // Update the invoice to mark it as manual collection
    const [updatedInvoice] = await db.update(invoices)
      .set({ 
        isManualCollection: true,
        updatedAt: new Date()
      })
      .where(eq(invoices.id, invoice.id))
      .returning();

    console.log(`[DEBUG] Created manual invoice for booking ${bookingId}, month ${month}`);
    return updatedInvoice;
  }

  // Mark invoice as manually collected (when payment is made)
  async markInvoiceAsManuallyCollected(invoiceId: string): Promise<Invoice> {
    const [updatedInvoice] = await db.update(invoices)
      .set({ 
        isManualCollection: true,
        updatedAt: new Date()
      })
      .where(eq(invoices.id, invoiceId))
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
    // Check if invoices already exist for this property and month (excluding manual collections)
    const existingInvoices = await db.select().from(invoices)
      .where(and(
        eq(invoices.propertyId, propertyId), 
        eq(invoices.invoiceMonth, month),
        eq(invoices.isManualCollection, false) // Only check auto-generated invoices
      ));

    if (existingInvoices.length > 0) {
      throw new Error(`Invoices for ${month} already exist for this property. Found ${existingInvoices.length} existing invoices.`);
    }

    // Get all active bookings for the property
    const activeBookings = await db.select().from(bookings)
      .where(and(eq(bookings.propertyId, propertyId), eq(bookings.status, 'active')));

    // Check which bookings already have manual invoices for this month
    const manualInvoices = await db.select().from(invoices)
      .where(and(
        eq(invoices.propertyId, propertyId),
        eq(invoices.invoiceMonth, month),
        eq(invoices.isManualCollection, true)
      ));

    const manualBookingIds = new Set(manualInvoices.map(inv => inv.bookingId));

    // Filter out bookings that already have manual invoices
    const bookingsToProcess = activeBookings.filter(booking => !manualBookingIds.has(booking.id));

    console.log(`[DEBUG] Total active bookings: ${activeBookings.length}`);
    console.log(`[DEBUG] Manual invoices already created: ${manualInvoices.length}`);
    console.log(`[DEBUG] Bookings to process for auto-generation: ${bookingsToProcess.length}`);

    const generatedInvoices: Invoice[] = [];

    for (const booking of bookingsToProcess) {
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
      isManualCollection: false, // This is auto-generated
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
    
    // Calculate prorated days correctly
    let proratedDays = 0;
    
    // If check-in is after the billing period, bill for 0 days
    if (actualBillingStart > billingPeriodEnd) {
      console.log(`[DEBUG] Check-in date ${actualBillingStart.toISOString().split('T')[0]} is after billing period end ${billingPeriodEnd.toISOString().split('T')[0]}, billing 0 days`);
      proratedDays = 0;
    } else {
      // Calculate days from billing start to billing end (inclusive)
      const diffTime = billingPeriodEnd.getTime() - actualBillingStart.getTime();
      proratedDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1; // Include both start and end date
      console.log(`[DEBUG] Billing from ${actualBillingStart.toISOString().split('T')[0]} to ${billingPeriodEnd.toISOString().split('T')[0]}: ${proratedDays} days`);
    }

    // Calculate prorated rent
    const monthlyRent = parseFloat(booking.monthlyRent.toString());
    const proratedRent = (monthlyRent * proratedDays) / totalDaysInMonth;

    // Add rent item with detailed calculation
    await this.createInvoiceItem({
      invoiceId: invoice.id,
      bookingId: booking.id,
      roomId: booking.roomId,
      itemType: 'rent',
      description: `Monthly Rent - ${booking.guestName}\nBilling Period: ${billingPeriodStart.toISOString().split('T')[0]} to ${billingPeriodEnd.toISOString().split('T')[0]}\nCalculation: ₹${monthlyRent} × ${proratedDays} days ÷ ${totalDaysInMonth} total days = ₹${proratedRent.toFixed(2)}`,
      quantity: '1',
      unitRate: monthlyRent.toString(),
      amount: proratedRent.toFixed(2),
      billingPeriodStart: billingPeriodStart.toISOString().split('T')[0],
      billingPeriodEnd: billingPeriodEnd.toISOString().split('T')[0],
      proratedDays,
      totalDaysInMonth,
    });
    totalAmount += proratedRent;

    // Get room information to check electricity configuration
    const [roomData] = await db.select().from(rooms).where(eq(rooms.id, booking.roomId));

    // Add electricity charges based on meter readings only
    const meterReadingResults = await db.select().from(meterReadings)
      .where(and(
        eq(meterReadings.roomId, booking.roomId),
        eq(meterReadings.readingPeriod, month),
        eq(meterReadings.isProcessed, false)
      ));

    console.log(`[DEBUG] Invoice generation for booking ${booking.id} (${booking.guestName}):`);
    console.log(`[DEBUG] Room ID: ${booking.roomId}, Month: ${month}`);
    console.log(`[DEBUG] Found ${meterReadingResults.length} meter readings`);
    console.log(`[DEBUG] Meter readings:`, meterReadingResults.map(r => ({
      id: r.id,
      meterNumber: r.meterNumber,
      unitsConsumed: r.unitsConsumed,
      ratePerUnit: r.ratePerUnit,
      readingPeriod: r.readingPeriod,
      isProcessed: r.isProcessed
    })));

    // Also check if this booking's room matches the meter reading room
    console.log(`[DEBUG] Checking if room ${booking.roomId} matches any meter reading rooms...`);

    // Process electricity charges - shared among room occupants
    const processedMeterReadings = new Set<string>();
    
    for (const reading of meterReadingResults) {
      // Skip if already processed for this invoice generation batch
      if (processedMeterReadings.has(reading.id)) continue;
      
      let effectiveRate = parseFloat(reading.ratePerUnit.toString());
      
      // Use room's electricity rate if configured and room has electricity included
      if (roomData && roomData.electricityIncluded && roomData.electricityRatePerUnit) {
        effectiveRate = parseFloat(roomData.electricityRatePerUnit.toString());
        console.log(`[DEBUG] Using room electricity rate: ₹${effectiveRate}/unit`);
      } else {
        console.log(`[DEBUG] Using meter reading rate: ₹${effectiveRate}/unit`);
      }
      
      const unitsConsumed = parseFloat(reading.unitsConsumed.toString());
      const totalElectricityAmount = unitsConsumed * effectiveRate;
      
      // Get all active bookings for this room to share electricity costs
      const roomBookings = await db.select().from(bookings)
        .where(and(
          eq(bookings.roomId, reading.roomId as string),
          eq(bookings.status, 'active')
        ));
      
      const numberOfOccupants = roomBookings.length;
      const sharedElectricityAmount = totalElectricityAmount / numberOfOccupants;
      
      console.log(`[DEBUG] Electricity sharing for room ${reading.roomId}:`);
      console.log(`[DEBUG] Total amount: ₹${totalElectricityAmount}, Occupants: ${numberOfOccupants}, Per person: ₹${sharedElectricityAmount.toFixed(2)}`);
      
      // Only add electricity charge for the current booking being processed
      const electricityItem = await this.createInvoiceItem({
        invoiceId: invoice.id,
        bookingId: booking.id,
        roomId: booking.roomId,
        meterReadingId: reading.id,
        itemType: 'electricity',
        description: `Electricity Consumption - ${booking.guestName}\nMeter Number: ${reading.meterNumber}\nTotal Units Consumed: ${reading.unitsConsumed} units\nRate per Unit: ₹${effectiveRate}\nTotal Room Consumption: ₹${totalElectricityAmount.toFixed(2)}\nNumber of Occupants: ${numberOfOccupants}\nShared Amount: ₹${totalElectricityAmount.toFixed(2)} ÷ ${numberOfOccupants} occupants = ₹${sharedElectricityAmount.toFixed(2)}`,
        quantity: (unitsConsumed / numberOfOccupants).toString(),
        unitRate: effectiveRate.toString(),
        amount: sharedElectricityAmount.toFixed(2),
        notes: `Meter: ${reading.meterNumber}, Reading Period: ${reading.readingPeriod}, Shared among ${numberOfOccupants} occupants`,
      });
      
      console.log(`[DEBUG] Created shared electricity item:`, electricityItem);
      totalAmount += sharedElectricityAmount;
      processedMeterReadings.add(reading.id);
      
      console.log(`[DEBUG] Updated total amount: ₹${totalAmount}`);
    }
    
    // Mark meter readings as processed only after all invoices in the batch are created
    for (const reading of meterReadingResults) {
      await db.update(meterReadings)
        .set({ isProcessed: true })
        .where(eq(meterReadings.id, reading.id));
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
    
    // Ensure we only calculate from check-in date forward
    let actualBillingStart, proratedDays;
    
    if (checkInDate > billingPeriodEnd) {
      // If check-in is after the billing period, no rent for this month
      proratedDays = 0;
      actualBillingStart = billingPeriodEnd;
    } else if (checkInDate > billingPeriodStart) {
      // Check-in is within the billing period - calculate from check-in date
      actualBillingStart = checkInDate;
      const diffTime = billingPeriodEnd.getTime() - actualBillingStart.getTime();
      proratedDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    } else {
      // Check-in is before billing period - full month
      actualBillingStart = billingPeriodStart;
      proratedDays = totalDaysInMonth;
    }

    // Calculate prorated rent (never negative)
    const monthlyRent = parseFloat(booking.monthlyRent.toString());
    const proratedRent = Math.max(0, (monthlyRent * proratedDays) / totalDaysInMonth);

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

    // Check for electricity charges based on room configuration
    const roomData = await db.select().from(rooms).where(eq(rooms.id, booking.roomId));
    const roomDetails = roomData[0];
    
    if (roomDetails && !roomDetails.ebIncludedInRent && !booking.isDayRentBooking) {
      // Get all active bookings for this room to calculate shared costs
      const roomBookings = await db.select().from(bookings)
        .where(and(
          eq(bookings.roomId, booking.roomId),
          eq(bookings.status, 'active')
        ));
      
      const numberOfOccupants = roomBookings.length;
      
      // For property-wide meter readings, we need to get total occupants across the entire property
      const propertyBookings = await db.select().from(bookings)
        .where(and(
          eq(bookings.propertyId, booking.propertyId),
          eq(bookings.status, 'active')
        ));
      
      const totalPropertyOccupants = propertyBookings.length;
      
      // Handle different electricity billing types
      switch (roomDetails.electricityBillingType) {
        case 'bimonthly_fixed':
          // Check for bimonthly charges in meter readings
          // First, try to find specific room meter readings
          let bimonthlyReadings = await db.select().from(meterReadings)
            .where(and(
              eq(meterReadings.roomId, booking.roomId),
              eq(meterReadings.readingPeriod, month),
              eq(meterReadings.isProcessed, false)
            ));
          
          // If no specific room readings, look for "All Rooms" readings for this property
          if (bimonthlyReadings.length === 0) {
            bimonthlyReadings = await db.select().from(meterReadings)
              .where(and(
                eq(meterReadings.propertyId, booking.propertyId),
                isNull(meterReadings.roomId), // "All Rooms" entries have null roomId
                eq(meterReadings.readingPeriod, month),
                eq(meterReadings.isProcessed, false)
              ));
          }
          
          for (const reading of bimonthlyReadings) {
            const bimonthlyCharge = parseFloat(reading.bimonthlyCharges?.toString() || '0');
            if (bimonthlyCharge > 0) {
              // Determine if this is a property-wide reading (roomId is null) or room-specific
              const isPropertyWideReading = reading.roomId === null;
              const occupantsToShareWith = isPropertyWideReading ? totalPropertyOccupants : numberOfOccupants;
              const sharedBimonthlyAmount = bimonthlyCharge / occupantsToShareWith;
              
              const shareDescription = isPropertyWideReading 
                ? `shared among ${totalPropertyOccupants} guests in property`
                : `shared among ${numberOfOccupants} occupants in room`;
              
              items.push({
                itemType: 'electricity',
                description: `Bimonthly electricity charges for ${booking.guestName} (${shareDescription})\nMeter: ${reading.meterNumber}, Total: ₹${bimonthlyCharge}`,
                quantity: 1,
                unitRate: sharedBimonthlyAmount,
                amount: sharedBimonthlyAmount,
                meterNumber: reading.meterNumber,
                totalUnits: 1,
                totalElectricity: bimonthlyCharge,
                numberOfOccupants: occupantsToShareWith
              });
              totalAmount += sharedBimonthlyAmount;
            }
          }
          break;
          
        case 'meter_reading':
          // Check for meter-based electricity charges (units consumed)
          // First, try to find specific room meter readings
          let meterReadingResults = await db.select().from(meterReadings)
            .where(and(
              eq(meterReadings.roomId, booking.roomId),
              eq(meterReadings.readingPeriod, month),
              eq(meterReadings.isProcessed, false)
            ));
          
          // If no specific room readings, look for "All Rooms" readings for this property
          if (meterReadingResults.length === 0) {
            meterReadingResults = await db.select().from(meterReadings)
              .where(and(
                eq(meterReadings.propertyId, booking.propertyId),
                isNull(meterReadings.roomId), // "All Rooms" entries have null roomId
                eq(meterReadings.readingPeriod, month),
                eq(meterReadings.isProcessed, false)
              ));
          }

          for (const reading of meterReadingResults) {
            let effectiveRate = parseFloat(reading.ratePerUnit.toString());
            
            // Use room's electricity rate if configured
            if (roomDetails.electricityIncluded && roomDetails.electricityRatePerUnit) {
              effectiveRate = parseFloat(roomDetails.electricityRatePerUnit.toString());
            }
            
            const unitsConsumed = parseFloat(reading.unitsConsumed.toString());
            const totalAmount_calculated = parseFloat(reading.totalAmount?.toString() || '0');
            
            // Use calculated total amount if available, otherwise calculate from units
            let totalElectricityAmount = totalAmount_calculated;
            if (totalElectricityAmount === 0 && unitsConsumed > 0 && effectiveRate > 0) {
              totalElectricityAmount = unitsConsumed * effectiveRate;
            }
            
            // Also check for bimonthly charges in meter readings
            const bimonthlyCharge = parseFloat(reading.bimonthlyCharges?.toString() || '0');
            if (bimonthlyCharge > 0) {
              totalElectricityAmount += bimonthlyCharge;
            }
            
            if (totalElectricityAmount > 0) {
              // Determine if this is a property-wide reading (roomId is null) or room-specific
              const isPropertyWideReading = reading.roomId === null;
              const occupantsToShareWith = isPropertyWideReading ? totalPropertyOccupants : numberOfOccupants;
              const sharedElectricityAmount = totalElectricityAmount / occupantsToShareWith;
              // Prorate electricity charges based on guest's stay duration in the billing period
              const proratedElectricityAmount = (sharedElectricityAmount * proratedDays) / totalDaysInMonth;
              
              const shareDescription = isPropertyWideReading 
                ? `shared among ${totalPropertyOccupants} guests in property`
                : `shared among ${numberOfOccupants} occupants in room`;
              
              let description = `Electricity consumption for ${booking.guestName} (${proratedDays}/${totalDaysInMonth} days, ${shareDescription})\nMeter: ${reading.meterNumber}`;
              if (unitsConsumed > 0) {
                description += `, Units: ${reading.unitsConsumed}, Rate: ₹${effectiveRate}`;
              }
              if (bimonthlyCharge > 0) {
                description += `, Bimonthly: ₹${bimonthlyCharge}`;
              }
              
              items.push({
                itemType: 'electricity',
                description: description,
                quantity: unitsConsumed > 0 ? unitsConsumed / occupantsToShareWith : 1,
                unitRate: effectiveRate > 0 ? effectiveRate : totalElectricityAmount,
                amount: proratedElectricityAmount,
                meterNumber: reading.meterNumber,
                totalUnits: unitsConsumed,
                totalElectricity: totalElectricityAmount,
                numberOfOccupants: occupantsToShareWith,
                proratedDays,
                totalDaysInMonth
              });
              totalAmount += proratedElectricityAmount;
            }
          }
          break;
          
        case 'room_rate':
          // Fixed rate per room - need to implement electricity charges table lookup
          const electricityChargeResults = await db.select().from(electricityCharges)
            .where(and(
              eq(electricityCharges.roomId, booking.roomId),
              eq(electricityCharges.isActive, true)
            ));
          
          for (const charge of electricityChargeResults) {
            const baseCharge = parseFloat(charge.baseElectricityCharge?.toString() || '0');
            const acCharge = charge.hasAC ? parseFloat(charge.acChargePerMonth?.toString() || '0') : 0;
            const roomElectricityTotal = baseCharge + acCharge;
            
            if (roomElectricityTotal > 0) {
              const sharedRoomAmount = roomElectricityTotal / numberOfOccupants;
              // Prorate room electricity charges based on guest's stay duration in the billing period
              const proratedRoomElectricityAmount = (sharedRoomAmount * proratedDays) / totalDaysInMonth;
              
              items.push({
                itemType: 'electricity',
                description: `Room electricity charges for ${booking.guestName} (${proratedDays}/${totalDaysInMonth} days, shared among ${numberOfOccupants} occupants)\nBase: ₹${baseCharge}${charge.hasAC ? `, AC: ₹${acCharge}` : ''}`,
                quantity: 1,
                unitRate: roomElectricityTotal,
                amount: proratedRoomElectricityAmount,
                totalUnits: 1,
                totalElectricity: roomElectricityTotal,
                numberOfOccupants,
                proratedDays,
                totalDaysInMonth
              });
              totalAmount += proratedRoomElectricityAmount;
            }
          }
          break;
      }
    }

    // Determine electricity type based on room configuration and booking type
    let electricityType = 'N/A';
    if (roomDetails) {
      if (booking.isDayRentBooking) {
        electricityType = 'Day Rent';
      } else {
        switch (roomDetails.electricityBillingType) {
          case 'meter_reading':
            electricityType = 'Monthly - Meter Reading';
            break;
          case 'room_rate':
            electricityType = 'Monthly - Room Rate';
            break;
          case 'included_in_rent':
            electricityType = 'Monthly - Included in Rent';
            break;
          case 'bimonthly_fixed':
            electricityType = 'Monthly - Bimonthly Fixed';
            break;
          default:
            electricityType = 'Monthly - Meter Reading';
        }
      }
    }

    return {
      customer: {
        name: booking.guestName,
        phone: booking.guestPhone,
        email: booking.guestEmail,
        roomId: booking.roomId,
        checkInDate: booking.checkInDate
      },
      room: roomDetails ? {
        roomNumber: roomDetails.roomNumber,
        roomType: roomDetails.roomType,
        totalBeds: roomDetails.totalBeds,
        occupiedBeds: roomDetails.occupiedBeds
      } : null,
      electricityType,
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

  async checkDuplicateMeterReading(
    propertyId: string, 
    meterNumber: string, 
    readingPeriod: string,
    roomId?: string
  ): Promise<{
    isDuplicate: boolean;
    message: string;
    conflictType?: string;
    existingEntry?: any;
  }> {
    // Check for existing entries for the same property, meter, and period
    const existingReadings = await db
      .select()
      .from(meterReadings)
      .where(and(
        eq(meterReadings.propertyId, propertyId),
        eq(meterReadings.meterNumber, meterNumber),
        eq(meterReadings.readingPeriod, readingPeriod)
      ));

    if (existingReadings.length === 0) {
      return { isDuplicate: false, message: "No duplicate found" };
    }

    // Check for specific conflicts
    for (const existing of existingReadings) {
      // Conflict 1: Specific room entry when "All Rooms" already exists
      if (!existing.roomId && roomId) {
        return {
          isDuplicate: true,
          message: `Cannot add specific room entry. An "All Rooms" entry already exists for meter ${meterNumber} in period ${readingPeriod}.`,
          conflictType: "all_rooms_exists",
          existingEntry: existing
        };
      }

      // Conflict 2: "All Rooms" entry when specific room entries exist
      if (existing.roomId && !roomId) {
        return {
          isDuplicate: true,
          message: `Cannot add "All Rooms" entry. Specific room entries already exist for meter ${meterNumber} in period ${readingPeriod}.`,
          conflictType: "specific_rooms_exist",
          existingEntry: existing
        };
      }

      // Conflict 3: Exact duplicate (same property, meter, period, and room)
      if (existing.roomId === roomId) {
        const roomInfo = roomId ? `room ${existing.roomId}` : "All Rooms";
        return {
          isDuplicate: true,
          message: `Duplicate entry found for meter ${meterNumber} in ${roomInfo} for period ${readingPeriod}.`,
          conflictType: "exact_duplicate",
          existingEntry: existing
        };
      }
    }

    return { isDuplicate: false, message: "No duplicate found" };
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

  async canDeleteMeterReading(id: string): Promise<{
    canDelete: boolean;
    reason?: string;
    hasInvoices?: boolean;
  }> {
    // Check if any invoices exist that might reference this meter reading
    // This is a simple check - in a more complex system, you might need to check invoice_items
    const reading = await db.select().from(meterReadings).where(eq(meterReadings.id, id)).limit(1);
    
    if (reading.length === 0) {
      return { canDelete: false, reason: "Meter reading not found" };
    }

    const meterReading = reading[0];
    
    // Check if reading is already processed (which might indicate it's been used in invoicing)
    if (meterReading.isProcessed) {
      return { 
        canDelete: false, 
        reason: "Cannot delete processed meter reading as it may be included in generated invoices",
        hasInvoices: true
      };
    }

    return { canDelete: true };
  }

  async deleteMeterReading(id: string): Promise<boolean> {
    const canDelete = await this.canDeleteMeterReading(id);
    
    if (!canDelete.canDelete) {
      throw new Error(canDelete.reason || "Cannot delete meter reading");
    }

    const result = await db.delete(meterReadings).where(eq(meterReadings.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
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

  // Bed transfer operations
  async getBedTransfers(bookingId?: string): Promise<BedTransfer[]> {
    const query = db
      .select({
        id: bedTransfers.id,
        bookingId: bedTransfers.bookingId,
        fromBedId: bedTransfers.fromBedId,
        toBedId: bedTransfers.toBedId,
        fromRoomId: bedTransfers.fromRoomId,
        toRoomId: bedTransfers.toRoomId,
        transferDate: bedTransfers.transferDate,
        reason: bedTransfers.reason,
        oldMonthlyRent: bedTransfers.oldMonthlyRent,
        newMonthlyRent: bedTransfers.newMonthlyRent,
        rentAdjustment: bedTransfers.rentAdjustment,
        proRatedOldRent: bedTransfers.proRatedOldRent,
        proRatedNewRent: bedTransfers.proRatedNewRent,
        adjustmentReason: bedTransfers.adjustmentReason,
        transferredBy: bedTransfers.transferredBy,
        createdAt: bedTransfers.createdAt,
        guestName: bookings.guestName,
        fromRoomNumber: sql<string>`from_room.room_number`.as('fromRoomNumber'),
        toRoomNumber: sql<string>`to_room.room_number`.as('toRoomNumber'),
        fromBedNumber: sql<string>`from_bed.bed_number`.as('fromBedNumber'),
        toBedNumber: sql<string>`to_bed.bed_number`.as('toBedNumber'),
      })
      .from(bedTransfers)
      .innerJoin(bookings, eq(bedTransfers.bookingId, bookings.id))
      .innerJoin(sql`${rooms} as from_room`, sql`${bedTransfers.fromRoomId} = from_room.id`)
      .innerJoin(sql`${rooms} as to_room`, sql`${bedTransfers.toRoomId} = to_room.id`)
      .innerJoin(sql`${beds} as from_bed`, sql`${bedTransfers.fromBedId} = from_bed.id`)
      .innerJoin(sql`${beds} as to_bed`, sql`${bedTransfers.toBedId} = to_bed.id`)
      .orderBy(desc(bedTransfers.createdAt));

    if (bookingId) {
      query.where(eq(bedTransfers.bookingId, bookingId));
    }

    return await query;
  }

  async createBedTransfer(transfer: InsertBedTransfer): Promise<BedTransfer> {
    const [created] = await db.insert(bedTransfers).values(transfer).returning();
    return created;
  }

  async getAvailableBedsForTransfer(currentBedId: string, propertyId: string): Promise<any[]> {
    // Get all beds in the same property that are not occupied and not the current bed
    const availableBeds = await db
      .select({
        bedId: beds.id,
        bedNumber: beds.bedNumber,
        roomId: beds.roomId,
        roomNumber: rooms.roomNumber,
        roomType: rooms.roomType,
        floor: rooms.floor,
        monthlyRent: rooms.monthlyRent,
        amenities: rooms.amenities,
        isOccupied: beds.isOccupied,
      })
      .from(beds)
      .innerJoin(rooms, eq(beds.roomId, rooms.id))
      .where(and(
        eq(rooms.propertyId, propertyId),
        eq(beds.isActive, true),
        eq(rooms.isActive, true), // Exclude rooms under maintenance
        eq(beds.isOccupied, false),
        sql`${beds.id} != ${currentBedId}`
      ))
      .orderBy(rooms.roomNumber, beds.bedNumber);

    return availableBeds;
  }

  async processGuestBedTransfer(transferData: {
    bookingId: string;
    fromBedId: string;
    toBedId: string;
    transferDate: string;
    reason?: string;
    transferredBy?: string;
  }): Promise<BedTransfer> {
    return await db.transaction(async (tx) => {
      // Get current booking details
      const [currentBooking] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, transferData.bookingId));

      if (!currentBooking) {
        throw new Error('Booking not found');
      }

      // Get current bed and room details
      const [fromBed] = await tx
        .select({
          bedId: beds.id,
          bedNumber: beds.bedNumber,
          roomId: beds.roomId,
          roomNumber: rooms.roomNumber,
          monthlyRent: rooms.monthlyRent,
        })
        .from(beds)
        .innerJoin(rooms, eq(beds.roomId, rooms.id))
        .where(eq(beds.id, transferData.fromBedId));

      // Get destination bed and room details
      const [toBed] = await tx
        .select({
          bedId: beds.id,
          bedNumber: beds.bedNumber,
          roomId: beds.roomId,
          roomNumber: rooms.roomNumber,
          monthlyRent: rooms.monthlyRent,
        })
        .from(beds)
        .innerJoin(rooms, eq(beds.roomId, rooms.id))
        .where(eq(beds.id, transferData.toBedId));

      if (!fromBed || !toBed) {
        throw new Error('Bed not found');
      }

      // Check if destination bed is available
      if (toBed.bedId === transferData.fromBedId) {
        throw new Error('Cannot transfer to the same bed');
      }

      const [occupiedCheck] = await tx
        .select({ count: count() })
        .from(beds)
        .where(and(
          eq(beds.id, transferData.toBedId),
          eq(beds.isOccupied, true)
        ));

      if (occupiedCheck.count > 0) {
        throw new Error('Destination bed is already occupied');
      }

      // Calculate rent adjustment and pro-rating
      const oldRent = parseFloat(fromBed.monthlyRent.toString());
      const newRent = parseFloat(toBed.monthlyRent.toString());
      const rentAdjustment = newRent - oldRent;
      
      // Calculate pro-rated amounts based on transfer date
      const transferDate = new Date(transferData.transferDate);
      const currentMonth = transferDate.getMonth();
      const currentYear = transferDate.getFullYear();
      const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
      const remainingDays = lastDayOfMonth - transferDate.getDate() + 1;
      
      const proRatedOldRent = (oldRent * remainingDays) / lastDayOfMonth;
      const proRatedNewRent = (newRent * remainingDays) / lastDayOfMonth;

      const adjustmentReason = `Transfer from Room ${fromBed.roomNumber} (Bed ${fromBed.bedNumber}) to Room ${toBed.roomNumber} (Bed ${toBed.bedNumber}) on ${transferData.transferDate}. Remaining days in month: ${remainingDays}/${lastDayOfMonth}. Old pro-rated rent: ₹${proRatedOldRent.toFixed(2)}, New pro-rated rent: ₹${proRatedNewRent.toFixed(2)}, Adjustment: ₹${(proRatedNewRent - proRatedOldRent).toFixed(2)}`;

      // Create bed transfer record
      const [bedTransfer] = await tx.insert(bedTransfers).values({
        bookingId: transferData.bookingId,
        fromBedId: transferData.fromBedId,
        toBedId: transferData.toBedId,
        fromRoomId: fromBed.roomId,
        toRoomId: toBed.roomId,
        transferDate: transferData.transferDate,
        reason: transferData.reason,
        oldMonthlyRent: oldRent.toString(),
        newMonthlyRent: newRent.toString(),
        rentAdjustment: rentAdjustment.toString(),
        proRatedOldRent: proRatedOldRent.toString(),
        proRatedNewRent: proRatedNewRent.toString(),
        adjustmentReason,
        transferredBy: transferData.transferredBy,
      }).returning();

      // Update booking with new bed and room
      await tx.update(bookings)
        .set({
          bedId: transferData.toBedId,
          roomId: toBed.roomId,
          monthlyRent: newRent.toString(),
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, transferData.bookingId));

      // Update bed occupancy status
      await tx.update(beds)
        .set({ isOccupied: false, updatedAt: new Date() })
        .where(eq(beds.id, transferData.fromBedId));

      await tx.update(beds)
        .set({ isOccupied: true, updatedAt: new Date() })
        .where(eq(beds.id, transferData.toBedId));

      // Update room occupied beds count
      await tx.update(rooms)
        .set({ 
          occupiedBeds: sql`${rooms.occupiedBeds} - 1`,
          updatedAt: new Date()
        })
        .where(eq(rooms.id, fromBed.roomId));

      await tx.update(rooms)
        .set({ 
          occupiedBeds: sql`${rooms.occupiedBeds} + 1`,
          updatedAt: new Date()
        })
        .where(eq(rooms.id, toBed.roomId));

      return bedTransfer;
    });
  }
}

export const storage = new DatabaseStorage();
