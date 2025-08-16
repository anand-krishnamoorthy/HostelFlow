import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  decimal,
  boolean,
  date,
  unique,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Properties table
export const properties = pgTable("properties", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  address: text("address").notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  state: varchar("state", { length: 100 }).notNull(),
  pincode: varchar("pincode", { length: 10 }).notNull(),
  managerId: varchar("manager_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Rooms table
export const rooms = pgTable("rooms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  propertyId: varchar("property_id").references(() => properties.id).notNull(),
  roomNumber: varchar("room_number", { length: 50 }).notNull(),
  roomType: varchar("room_type", { length: 50 }).notNull(), // single, double, triple, quad, quintuple
  floor: varchar("floor", { length: 20 }).notNull().default('Ground'), // Ground, 1st Floor, 2nd Floor, etc.
  totalBeds: integer("total_beds").notNull(),
  occupiedBeds: integer("occupied_beds").notNull().default(0),
  monthlyRent: decimal("monthly_rent", { precision: 10, scale: 2 }).notNull(),
  dayRent: decimal("day_rent", { precision: 10, scale: 2 }).notNull().default('0'),
  securityDeposit: decimal("security_deposit", { precision: 10, scale: 2 }).notNull(),
  amenities: text("amenities").array().default(sql`'{}'::text[]`), // ["Airconditioner", "Free Parking", "Washing Machine", "CCTV"]
  electricityIncluded: boolean("electricity_included").notNull().default(false), // Whether electricity charges should be auto-calculated
  electricityRatePerUnit: decimal("electricity_rate_per_unit", { precision: 10, scale: 2 }).default('0'), // Rate per kWh unit
  ebIncludedInRent: boolean("eb_included_in_rent").notNull().default(false), // Whether electricity bill is included in rent (no separate EB charging)
  electricityBillingType: varchar("electricity_billing_type", { length: 30 }).notNull().default('meter_reading'), // 'meter_reading', 'room_rate', 'included_in_rent', 'bimonthly_fixed'
  bimonthlyCharges: decimal("bimonthly_charges", { precision: 10, scale: 2 }).default('0'), // Fixed bimonthly electricity charges
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Beds table for individual bed management
export const beds = pgTable("beds", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roomId: varchar("room_id").references(() => rooms.id).notNull(),
  bedNumber: varchar("bed_number", { length: 10 }).notNull(), // e.g., "A1", "B2", etc.
  isOccupied: boolean("is_occupied").default(false),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueRoomBed: unique().on(table.roomId, table.bedNumber),
}));

// Leads table
export const leads = pgTable("leads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  email: varchar("email", { length: 255 }),
  source: varchar("source", { length: 100 }).notNull(), // JustDial, Google, Referral, etc.
  status: varchar("status", { length: 50 }).notNull().default('contact'), // contact, scheduled, visited, converted, lost
  propertyId: varchar("property_id").references(() => properties.id),
  notes: text("notes"),
  visitDate: timestamp("visit_date"),
  assignedTo: varchar("assigned_to").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Bookings table
export const bookings = pgTable("bookings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  leadId: varchar("lead_id").references(() => leads.id),
  propertyId: varchar("property_id").references(() => properties.id).notNull(),
  roomId: varchar("room_id").references(() => rooms.id).notNull(),
  bedId: varchar("bed_id").references(() => beds.id),
  guestName: varchar("guest_name", { length: 255 }).notNull(),
  guestPhone: varchar("guest_phone", { length: 20 }).notNull(),
  guestEmail: varchar("guest_email", { length: 255 }),
  guestAddress: text("guest_address"),
  permanentAddress: text("permanent_address"),
  emergencyContactName: varchar("emergency_contact_name", { length: 255 }),
  emergencyContactPhone: varchar("emergency_contact_phone", { length: 20 }),
  alternateContactName: varchar("alternate_contact_name", { length: 255 }),
  alternateContactPhone: varchar("alternate_contact_phone", { length: 20 }),
  vehicleType: varchar("vehicle_type", { length: 20 }), // 'Car', 'Bike', or null for no vehicle
  vehicleRegistration: varchar("vehicle_registration", { length: 20 }), // Registration number
  idProofType: varchar("id_proof_type", { length: 50 }).notNull(),
  idProofNumber: varchar("id_proof_number", { length: 100 }).notNull(),
  checkInDate: date("check_in_date").notNull(),
  checkOutDate: date("check_out_date"),
  monthlyRent: decimal("monthly_rent", { precision: 10, scale: 2 }).notNull(),
  dayRent: decimal("day_rent", { precision: 10, scale: 2 }).default('0'), // Daily rent amount if applicable
  isDayRentBooking: boolean("is_day_rent_booking").notNull().default(false), // Flag to indicate day-based billing
  securityDeposit: decimal("security_deposit", { precision: 10, scale: 2 }).notNull(),
  advanceAmount: decimal("advance_amount", { precision: 10, scale: 2 }).default('0'),
  status: varchar("status", { length: 50 }).notNull().default('active'), // active, checkout_notice, checked_out
  noticeDate: date("notice_date"),
  actualCheckoutDate: date("actual_checkout_date"),
  refundAmount: decimal("refund_amount", { precision: 10, scale: 2 }).default('0'),
  refundReason: text("refund_reason"),
  isSecurityDepositDeducted: boolean("is_security_deposit_deducted").default(false),
  unservedNoticeDays: integer("unserved_notice_days").default(0),
  rentForUnservedDays: decimal("rent_for_unserved_days", { precision: 10, scale: 2 }).default('0'),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payments table
export const payments = pgTable("payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: varchar("booking_id").references(() => bookings.id).notNull(),
  invoiceId: varchar("invoice_id").references(() => invoices.id), // Link to invoice when payment is against an invoice
  paymentType: varchar("payment_type", { length: 50 }).notNull(), // rent, deposit, advance, utility
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  isPartPayment: boolean("is_part_payment").notNull().default(false), // Flag to indicate if this is a partial payment
  remainingAmount: decimal("remaining_amount", { precision: 10, scale: 2 }).default('0'), // Amount still owed after this payment
  paymentDate: date("payment_date").notNull(),
  paymentMonth: varchar("payment_month", { length: 10 }), // YYYY-MM for rent payments
  paymentMethod: varchar("payment_method", { length: 50 }).notNull(), // cash, upi, bank_transfer, card
  transactionId: varchar("transaction_id", { length: 255 }),
  notes: text("notes"),
  collectedBy: varchar("collected_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Complaints table
export const complaints = pgTable("complaints", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: varchar("booking_id").references(() => bookings.id).notNull(),
  complaintType: varchar("complaint_type", { length: 100 }).notNull(), // maintenance, cleanliness, noise, other
  description: text("description").notNull(),
  priority: varchar("priority", { length: 20 }).notNull().default('medium'), // low, medium, high, urgent
  status: varchar("status", { length: 50 }).notNull().default('open'), // open, in_progress, resolved, closed
  reportedBy: varchar("reported_by", { length: 255 }).notNull(),
  assignedTo: varchar("assigned_to").references(() => users.id),
  resolutionNotes: text("resolution_notes"),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Invoice system for individual customer billing
export const invoices = pgTable("invoices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  propertyId: varchar("property_id").references(() => properties.id).notNull(),
  bookingId: varchar("booking_id").references(() => bookings.id).notNull(), // Each invoice belongs to a specific customer/booking
  customerName: varchar("customer_name").notNull(),
  customerPhone: varchar("customer_phone"),
  customerEmail: varchar("customer_email"),
  invoiceNumber: varchar("invoice_number").notNull().unique(),
  invoiceMonth: varchar("invoice_month").notNull(), // YYYY-MM format
  totalAmount: decimal("total_amount", { precision: 12, scale: 2 }).notNull(),
  status: varchar("status").notNull().default('draft'), // 'draft', 'sent', 'paid', 'overdue'
  dueDate: timestamp("due_date").notNull(),
  paidAt: timestamp("paid_at"),
  isManualCollection: boolean("is_manual_collection").notNull().default(false), // True if manually selected for collection, excludes from auto-generation
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Individual line items for each invoice
export const invoiceItems = pgTable("invoice_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  invoiceId: varchar("invoice_id").references(() => invoices.id).notNull(),
  bookingId: varchar("booking_id").references(() => bookings.id),
  roomId: varchar("room_id").references(() => rooms.id),
  meterReadingId: varchar("meter_reading_id").references(() => meterReadings.id), // Link to meter reading for electricity charges
  itemType: varchar("item_type").notNull(), // 'rent', 'electricity', 'maintenance', 'other'
  description: varchar("description").notNull(),
  quantity: decimal("quantity", { precision: 8, scale: 2 }).default('1'),
  unitRate: decimal("unit_rate", { precision: 10, scale: 2 }).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  billingPeriodStart: date("billing_period_start"), // For prorated calculations
  billingPeriodEnd: date("billing_period_end"), // For prorated calculations
  proratedDays: integer("prorated_days"), // Number of days for prorated billing
  totalDaysInMonth: integer("total_days_in_month"), // Total days in billing month
  notes: text("notes"),
});

// AC charges configuration per room
export const electricityCharges = pgTable("electricity_charges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roomId: varchar("room_id").references(() => rooms.id).notNull(),
  bookingId: varchar("booking_id").references(() => bookings.id),
  hasAC: boolean("has_ac").notNull().default(false),
  acChargePerMonth: decimal("ac_charge_per_month", { precision: 8, scale: 2 }).default('0'),
  baseElectricityCharge: decimal("base_electricity_charge", { precision: 8, scale: 2 }).default('0'),
  effectiveFrom: timestamp("effective_from").notNull().defaultNow(),
  effectiveTo: timestamp("effective_to"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// EB Meter readings for consumption-based electricity billing  
export const meterReadings = pgTable("meter_readings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  propertyId: varchar("property_id").references(() => properties.id).notNull(),
  roomId: varchar("room_id").references(() => rooms.id),
  meterNumber: varchar("meter_number").notNull(),
  readingDate: date("reading_date").notNull(),
  currentReading: decimal("current_reading", { precision: 10, scale: 2 }).notNull(),
  previousReading: decimal("previous_reading", { precision: 10, scale: 2 }).default('0'),
  unitsConsumed: decimal("units_consumed", { precision: 10, scale: 2 }).notNull(),
  ratePerUnit: decimal("rate_per_unit", { precision: 6, scale: 2 }).notNull(),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  readingPeriod: varchar("reading_period").notNull(), // 'YYYY-MM' format for billing month
  bimonthlyCharges: decimal("bimonthly_charges", { precision: 10, scale: 2 }).default('0'), // Fixed bimonthly EB charges
  isProcessed: boolean("is_processed").notNull().default(false),
  notes: text("notes"),
  uploadedBy: varchar("uploaded_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Communication log for tracking messages
export const communications = pgTable("communications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  recipientType: varchar("recipient_type").notNull(), // 'customer', 'lead', 'staff'
  recipientId: varchar("recipient_id").notNull(), // ID of booking, lead, or user
  recipientPhone: varchar("recipient_phone").notNull(),
  recipientName: varchar("recipient_name").notNull(),
  messageType: varchar("message_type").notNull(), // 'booking_confirmation', 'payment_reminder', 'check_in_reminder', etc.
  channel: varchar("channel").notNull(), // 'sms'
  subject: varchar("subject"),
  messageContent: text("message_content").notNull(),
  templateUsed: varchar("template_used"), // Template identifier
  status: varchar("status").notNull().default('pending'), // 'pending', 'sent', 'delivered', 'failed', 'read'
  externalMessageId: varchar("external_message_id"), // Twilio SID or other provider ID
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  readAt: timestamp("read_at"),
  failureReason: text("failure_reason"),
  retryCount: integer("retry_count").default(0),
  scheduledFor: timestamp("scheduled_for"), // For scheduled messages
  sentBy: varchar("sent_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Message templates for automated communications
export const messageTemplates = pgTable("message_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull().unique(),
  category: varchar("category").notNull(), // 'booking', 'payment', 'maintenance', 'marketing'
  messageType: varchar("message_type").notNull(), // 'booking_confirmation', 'payment_reminder', etc.
  subject: varchar("subject"),
  templateContent: text("template_content").notNull(), // With placeholders like {{guestName}}
  whatsappTemplate: text("whatsapp_template"), // WhatsApp approved template content
  variables: text("variables"), // JSON array of variable names
  isActive: boolean("is_active").notNull().default(true),
  language: varchar("language").default('en'),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Bed transfers table for tracking guest bed changes and rent adjustments
export const bedTransfers = pgTable("bed_transfers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: varchar("booking_id").references(() => bookings.id).notNull(),
  fromBedId: varchar("from_bed_id").references(() => beds.id).notNull(),
  toBedId: varchar("to_bed_id").references(() => beds.id).notNull(),
  fromRoomId: varchar("from_room_id").references(() => rooms.id).notNull(),
  toRoomId: varchar("to_room_id").references(() => rooms.id).notNull(),
  transferDate: date("transfer_date").notNull(),
  reason: text("reason"), // Reason for bed transfer
  oldMonthlyRent: decimal("old_monthly_rent", { precision: 10, scale: 2 }).notNull(),
  newMonthlyRent: decimal("new_monthly_rent", { precision: 10, scale: 2 }).notNull(),
  rentAdjustment: decimal("rent_adjustment", { precision: 10, scale: 2 }).notNull().default('0'), // Positive for increase, negative for decrease
  proRatedOldRent: decimal("pro_rated_old_rent", { precision: 10, scale: 2 }).default('0'), // Pro-rated amount for old bed
  proRatedNewRent: decimal("pro_rated_new_rent", { precision: 10, scale: 2 }).default('0'), // Pro-rated amount for new bed
  adjustmentReason: text("adjustment_reason"), // Explanation of rent adjustment calculation
  transferredBy: varchar("transferred_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas for new tables
export const insertMeterReadingSchema = createInsertSchema(meterReadings).omit({
  id: true,
  createdAt: true,
});

export const insertCommunicationSchema = createInsertSchema(communications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMessageTemplateSchema = createInsertSchema(messageTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBedTransferSchema = createInsertSchema(bedTransfers).omit({
  id: true,
  createdAt: true,
});

// Types
export type Communication = typeof communications.$inferSelect;
export type InsertCommunication = typeof communications.$inferInsert;
export type MessageTemplate = typeof messageTemplates.$inferSelect;
export type InsertMessageTemplate = typeof messageTemplates.$inferInsert;

// Relations
export const propertiesRelations = relations(properties, ({ one, many }) => ({
  manager: one(users, {
    fields: [properties.managerId],
    references: [users.id],
  }),
  rooms: many(rooms),
  leads: many(leads),
  bookings: many(bookings),
}));

export const roomsRelations = relations(rooms, ({ one, many }) => ({
  property: one(properties, {
    fields: [rooms.propertyId],
    references: [properties.id],
  }),
  beds: many(beds),
  bookings: many(bookings),
}));

export const bedsRelations = relations(beds, ({ one, many }) => ({
  room: one(rooms, {
    fields: [beds.roomId],
    references: [rooms.id],
  }),
  bookings: many(bookings),
}));

export const leadsRelations = relations(leads, ({ one }) => ({
  property: one(properties, {
    fields: [leads.propertyId],
    references: [properties.id],
  }),
  assignedUser: one(users, {
    fields: [leads.assignedTo],
    references: [users.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  lead: one(leads, {
    fields: [bookings.leadId],
    references: [leads.id],
  }),
  property: one(properties, {
    fields: [bookings.propertyId],
    references: [properties.id],
  }),
  room: one(rooms, {
    fields: [bookings.roomId],
    references: [rooms.id],
  }),
  bed: one(beds, {
    fields: [bookings.bedId],
    references: [beds.id],
  }),
  payments: many(payments),
  complaints: many(complaints),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  booking: one(bookings, {
    fields: [payments.bookingId],
    references: [bookings.id],
  }),
  invoice: one(invoices, {
    fields: [payments.invoiceId],
    references: [invoices.id],
  }),
  collector: one(users, {
    fields: [payments.collectedBy],
    references: [users.id],
  }),
}));

export const complaintsRelations = relations(complaints, ({ one }) => ({
  booking: one(bookings, {
    fields: [complaints.bookingId],
    references: [bookings.id],
  }),
  assignedUser: one(users, {
    fields: [complaints.assignedTo],
    references: [users.id],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  property: one(properties, {
    fields: [invoices.propertyId],
    references: [properties.id],
  }),
  items: many(invoiceItems),
}));

export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, {
    fields: [invoiceItems.invoiceId],
    references: [invoices.id],
  }),
  booking: one(bookings, {
    fields: [invoiceItems.bookingId],
    references: [bookings.id],
  }),
  room: one(rooms, {
    fields: [invoiceItems.roomId],
    references: [rooms.id],
  }),
}));

export const electricityChargesRelations = relations(electricityCharges, ({ one }) => ({
  room: one(rooms, {
    fields: [electricityCharges.roomId],
    references: [rooms.id],
  }),
  booking: one(bookings, {
    fields: [electricityCharges.bookingId],
    references: [bookings.id],
  }),
}));

export const bedTransfersRelations = relations(bedTransfers, ({ one }) => ({
  booking: one(bookings, {
    fields: [bedTransfers.bookingId],
    references: [bookings.id],
  }),
  fromBed: one(beds, {
    fields: [bedTransfers.fromBedId],
    references: [beds.id],
  }),
  toBed: one(beds, {
    fields: [bedTransfers.toBedId],
    references: [beds.id],
  }),
  fromRoom: one(rooms, {
    fields: [bedTransfers.fromRoomId],
    references: [rooms.id],
  }),
  toRoom: one(rooms, {
    fields: [bedTransfers.toRoomId],
    references: [rooms.id],
  }),
  transferredByUser: one(users, {
    fields: [bedTransfers.transferredBy],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertPropertySchema = createInsertSchema(properties).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertRoomSchema = createInsertSchema(rooms).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBedSchema = createInsertSchema(beds).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLeadSchema = createInsertSchema(leads)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    phone: z.string()
      .min(1, "Phone number is required")
      .regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9"),
    propertyId: z.string().nullable().optional()
      .transform(val => val === 'none' ? null : val),
  });

export const insertBookingSchema = createInsertSchema(bookings)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    guestPhone: z.string()
      .min(1, "Phone number is required")
      .regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9"),
    emergencyContactPhone: z.string()
      .optional()
      .refine((val) => {
        if (!val || val === '') return true; // Allow empty
        return /^[6-9]\d{9}$/.test(val);
      }, "Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9"),
    alternateContactPhone: z.string()
      .optional()
      .refine((val) => {
        if (!val || val === '') return true; // Allow empty
        return /^[6-9]\d{9}$/.test(val);
      }, "Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9"),
  });

// Checkout schema for processing guest checkout
export const checkoutBookingSchema = z.object({
  actualCheckoutDate: z.string().transform(val => new Date(val)),
  refundReason: z.string().optional(),
});

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
});

export const insertComplaintSchema = createInsertSchema(complaints).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertInvoiceSchema = createInsertSchema(invoices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertInvoiceItemSchema = createInsertSchema(invoiceItems).omit({
  id: true,
});

export const insertElectricityChargeSchema = createInsertSchema(electricityCharges).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Property = typeof properties.$inferSelect;
export type InsertProperty = z.infer<typeof insertPropertySchema>;

// Export additional types for tables
export type MeterReading = typeof meterReadings.$inferSelect;
export type InsertMeterReading = typeof meterReadings.$inferInsert;
export type Room = typeof rooms.$inferSelect;
export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Bed = typeof beds.$inferSelect;
export type InsertBed = z.infer<typeof insertBedSchema>;
export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Payment = typeof payments.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Complaint = typeof complaints.$inferSelect;
export type InsertComplaint = z.infer<typeof insertComplaintSchema>;

export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;

export type InvoiceItem = typeof invoiceItems.$inferSelect;
export type InsertInvoiceItem = z.infer<typeof insertInvoiceItemSchema>;

export type ElectricityCharge = typeof electricityCharges.$inferSelect;
export type InsertElectricityCharge = z.infer<typeof insertElectricityChargeSchema>;

export type BedTransfer = typeof bedTransfers.$inferSelect;
export type InsertBedTransfer = z.infer<typeof insertBedTransferSchema>;
