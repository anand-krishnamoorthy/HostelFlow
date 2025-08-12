import {
  users,
  properties,
  rooms,
  leads,
  bookings,
  payments,
  complaints,
  type User,
  type UpsertUser,
  type Property,
  type InsertProperty,
  type Room,
  type InsertRoom,
  type Lead,
  type InsertLead,
  type Booking,
  type InsertBooking,
  type Payment,
  type InsertPayment,
  type Complaint,
  type InsertComplaint,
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
}

export const storage = new DatabaseStorage();
