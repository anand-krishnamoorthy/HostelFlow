import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { messagingService } from "./messaging";
import { 
  insertPropertySchema,
  insertRoomSchema,
  insertBedSchema,
  insertLeadSchema,
  insertBookingSchema,
  insertPaymentSchema,
  insertComplaintSchema,
  insertMeterReadingSchema,
  checkoutBookingSchema,
  insertBedTransferSchema,
  beds,
  bookings,
  rooms,
  properties,
  leads,
  bedTransfers
} from "@shared/schema";
import { eq, desc, and, sql, count } from 'drizzle-orm';
import { db } from './db';

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Dashboard routes
  app.get('/api/dashboard/stats', isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Property routes
  app.get('/api/properties', isAuthenticated, async (req, res) => {
    try {
      const properties = await storage.getProperties();
      res.json(properties);
    } catch (error) {
      console.error("Error fetching properties:", error);
      res.status(500).json({ message: "Failed to fetch properties" });
    }
  });

  app.get('/api/properties/stats', isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getPropertyStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching property stats:", error);
      res.status(500).json({ message: "Failed to fetch property stats" });
    }
  });

  app.get('/api/properties/:id', isAuthenticated, async (req, res) => {
    try {
      const property = await storage.getProperty(req.params.id);
      if (!property) {
        return res.status(404).json({ message: "Property not found" });
      }
      res.json(property);
    } catch (error) {
      console.error("Error fetching property:", error);
      res.status(500).json({ message: "Failed to fetch property" });
    }
  });

  app.post('/api/properties', isAuthenticated, async (req: any, res) => {
    try {
      const data = insertPropertySchema.parse(req.body);
      data.managerId = req.user.claims.sub;
      const property = await storage.createProperty(data);
      res.status(201).json(property);
    } catch (error) {
      console.error("Error creating property:", error);
      res.status(400).json({ message: "Failed to create property" });
    }
  });

  app.patch('/api/properties/:id', isAuthenticated, async (req, res) => {
    try {
      const data = insertPropertySchema.partial().parse(req.body);
      const property = await storage.updateProperty(req.params.id, data);
      res.json(property);
    } catch (error) {
      console.error("Error updating property:", error);
      res.status(400).json({ message: "Failed to update property" });
    }
  });

  // Room routes
  app.get('/api/rooms', isAuthenticated, async (req, res) => {
    try {
      const propertyId = req.query.propertyId as string;
      const rooms = await storage.getRooms(propertyId);
      res.json(rooms);
    } catch (error) {
      console.error("Error fetching rooms:", error);
      res.status(500).json({ message: "Failed to fetch rooms" });
    }
  });

  app.get('/api/rooms/available/:propertyId', isAuthenticated, async (req, res) => {
    try {
      // Get rooms with accurate bed availability calculation
      const roomsWithAvailability = await db
        .select({
          id: rooms.id,
          roomNumber: rooms.roomNumber,
          roomType: rooms.roomType,
          totalBeds: rooms.totalBeds,
          monthlyRent: rooms.monthlyRent,
          dayRent: rooms.dayRent,
          securityDeposit: rooms.securityDeposit,
          isActive: rooms.isActive,
          // Calculate actual available beds from bed table
          occupiedBeds: sql<number>`(
            SELECT COUNT(*) 
            FROM ${beds} 
            WHERE ${beds.roomId} = ${rooms.id} 
            AND ${beds.isOccupied} = true 
            AND ${beds.isActive} = true
          )`,
          availableBeds: sql<number>`(
            SELECT COUNT(*) 
            FROM ${beds} 
            WHERE ${beds.roomId} = ${rooms.id} 
            AND ${beds.isOccupied} = false 
            AND ${beds.isActive} = true
          )`
        })
        .from(rooms)
        .where(
          and(
            eq(rooms.propertyId, req.params.propertyId),
            eq(rooms.isActive, true)
          )
        )

        .orderBy(rooms.roomNumber);

      // Filter to only rooms with available beds
      const availableRooms = roomsWithAvailability.filter(room => room.availableBeds > 0);
      
      res.json(availableRooms);
    } catch (error) {
      console.error("Error fetching available rooms:", error);
      res.status(500).json({ message: "Failed to fetch available rooms" });
    }
  });

  app.get('/api/rooms/vacant', isAuthenticated, async (req, res) => {
    try {
      const propertyId = req.query.propertyId as string;
      const vacantRooms = await storage.getVacantRooms(propertyId);
      res.json(vacantRooms);
    } catch (error) {
      console.error("Error fetching vacant rooms:", error);
      res.status(500).json({ message: "Failed to fetch vacant rooms" });
    }
  });

  // Rooms with guest details endpoint for card view
  app.get('/api/rooms/with-guests', isAuthenticated, async (req, res) => {
    try {
      const rooms = await storage.getRooms();
      const properties = await storage.getProperties();
      const bookings = await storage.getBookings();
      const beds = await storage.getBeds();
      
      // Map rooms with their guests and property details
      const roomsWithGuests = rooms.map((room: any) => {
        const property = properties.find((p: any) => p.id === room.propertyId);
        const roomBookings = bookings.filter((b: any) => b.roomId === room.id && b.status === 'active');
        const roomBeds = beds.filter((b: any) => b.roomId === room.id);
        
        return {
          ...room,
          propertyName: property?.name || 'Unknown',
          property: property,
          guests: roomBookings.map((booking: any) => ({
            name: booking.guestName,
            phone: booking.guestPhone,
            email: booking.guestEmail,
            checkInDate: booking.checkInDate,
            bedId: booking.bedId,
            bedNumber: beds.find((b: any) => b.id === booking.bedId)?.bedNumber || 'Unknown'
          })),
          totalBeds: room.totalBeds,
          occupiedBeds: roomBookings.length,
          availableBeds: room.totalBeds - roomBookings.length,
          occupancyRate: room.totalBeds > 0 ? Math.round((roomBookings.length / room.totalBeds) * 100) : 0
        };
      });
      
      res.json(roomsWithGuests);
    } catch (error) {
      console.error('Error fetching rooms with guests:', error);
      res.status(500).json({ message: 'Failed to fetch rooms with guests' });
    }
  });

  app.get('/api/rooms/:id', isAuthenticated, async (req, res) => {
    try {
      const room = await storage.getRoom(req.params.id);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      res.json(room);
    } catch (error) {
      console.error("Error fetching room:", error);
      res.status(500).json({ message: "Failed to fetch room" });
    }
  });

  app.post('/api/rooms', isAuthenticated, async (req, res) => {
    try {
      const data = insertRoomSchema.parse(req.body);
      
      // Use transaction to create room and beds together
      const result = await db.transaction(async (tx) => {
        // Create the room first
        const [newRoom] = await tx.insert(rooms).values(data).returning();
        
        // Automatically create beds for the room
        const bedPromises = [];
        for (let i = 1; i <= data.totalBeds; i++) {
          const bedNumber = `B${i}`;
          bedPromises.push(
            tx.insert(beds).values({
              roomId: newRoom.id,
              bedNumber,
              isOccupied: false,
              isActive: true,
            })
          );
        }
        
        // Create all beds
        await Promise.all(bedPromises);
        
        return newRoom;
      });
      
      res.status(201).json(result);
    } catch (error) {
      console.error("Error creating room:", error);
      res.status(400).json({ message: "Failed to create room" });
    }
  });

  app.post('/api/rooms/bulk', isAuthenticated, async (req, res) => {
    try {
      const { propertyId, floor, roomConfigurations, amenities } = req.body;
      
      // Get property to generate room numbers
      const property = await storage.getProperty(propertyId);
      if (!property) {
        return res.status(404).json({ message: "Property not found" });
      }

      // Get property prefix (first 3 characters)
      const propertyPrefix = property.name.substring(0, 3).toUpperCase();

      // Get existing rooms count for this property to determine starting room number
      const existingRooms = await db
        .select()
        .from(rooms)
        .where(eq(rooms.propertyId, propertyId));
      
      let startingRoomNumber = existingRooms.length + 1;

      // Auto-determine bed count based on room type
      const bedCounts = {
        'single': 1,
        'double': 2,
        'triple': 3,
        'quad': 4,
        'quintuple': 5
      };

      const createdRooms: any[] = [];
      let totalRoomsCreated = 0;
      let totalBedsCreated = 0;

      // Use transaction to create all rooms and beds
      await db.transaction(async (tx) => {
        for (const config of roomConfigurations) {
          const { roomType, count, monthlyRent, securityDeposit, electricityIncluded, electricityRatePerUnit } = config;
          const totalBeds = bedCounts[roomType as keyof typeof bedCounts] || 1;

          for (let i = 0; i < count; i++) {
            const roomNumber = `${propertyPrefix}R${startingRoomNumber}`;
            startingRoomNumber++;
            
            // Create room
            const roomData = {
              propertyId,
              roomNumber,
              roomType,
              floor: floor || 'Ground',
              totalBeds,
              monthlyRent: monthlyRent.toString(),
              securityDeposit: securityDeposit.toString(),
              amenities: amenities || [],
              electricityIncluded: electricityIncluded || false,
              electricityRatePerUnit: electricityRatePerUnit?.toString() || "0",
              occupiedBeds: 0,
              isActive: true,
            };

            const [newRoom] = await tx.insert(rooms).values(roomData).returning();
            createdRooms.push(newRoom);
            totalRoomsCreated++;

            // Create beds for the room
            const bedPromises = [];
            for (let j = 1; j <= totalBeds; j++) {
              const bedNumber = `B${j}`;
              bedPromises.push(
                tx.insert(beds).values({
                  roomId: newRoom.id,
                  bedNumber,
                  isOccupied: false,
                  isActive: true,
                })
              );
              totalBedsCreated++;
            }
            
            await Promise.all(bedPromises);
          }
        }
      });

      res.status(201).json({
        message: `Successfully created ${totalRoomsCreated} rooms with ${totalBedsCreated} beds`,
        roomsCreated: totalRoomsCreated,
        bedsCreated: totalBedsCreated,
        rooms: createdRooms
      });
    } catch (error) {
      console.error("Error creating bulk rooms:", error);
      res.status(400).json({ message: "Failed to create rooms" });
    }
  });

  app.patch('/api/rooms/:id', isAuthenticated, async (req, res) => {
    try {
      const data = insertRoomSchema.partial().parse(req.body);
      const room = await storage.updateRoom(req.params.id, data);
      res.json(room);
    } catch (error) {
      console.error("Error updating room:", error);
      res.status(400).json({ message: "Failed to update room" });
    }
  });

  app.patch('/api/rooms/:id/toggle-status', isAuthenticated, async (req, res) => {
    try {
      const room = await storage.getRoom(req.params.id);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      const updatedRoom = await storage.updateRoom(req.params.id, { isActive: !room.isActive });
      res.json(updatedRoom);
    } catch (error) {
      console.error("Error toggling room status:", error);
      res.status(400).json({ message: "Failed to toggle room status" });
    }
  });

  // Bed routes
  app.get('/api/beds', isAuthenticated, async (req, res) => {
    try {
      const roomId = req.query.roomId as string;
      const beds = await storage.getBeds(roomId);
      res.json(beds);
    } catch (error) {
      console.error("Error fetching beds:", error);
      res.status(500).json({ message: "Failed to fetch beds" });
    }
  });

  // IMPORTANT: This must come BEFORE the parameterized /api/beds/:id route
  app.get('/api/beds/detailed', isAuthenticated, async (req, res) => {
    try {
      const beds = await storage.getBeds();
      const rooms = await storage.getRooms();
      const properties = await storage.getProperties();
      const bookings = await storage.getBookings();
      
      // Map beds with room and property details, and occupancy status
      const bedsWithDetails = beds.map((bed: any) => {
        const room = rooms.find((r: any) => r.id === bed.roomId);
        const property = properties.find((p: any) => p.id === room?.propertyId);
        const booking = bookings.find((b: any) => b.bedId === bed.id && b.status === 'active');
        
        return {
          ...bed,
          roomNumber: room?.roomNumber || 'Unknown',
          roomType: room?.roomType || 'Unknown',
          monthlyRent: room?.monthlyRent || null,
          securityDeposit: room?.securityDeposit || null,
          propertyName: property?.name || 'Unknown',
          propertyAddress: property?.address || null,
          propertyCity: property?.city || null,
          propertyId: room?.propertyId || null,
          roomId: bed.roomId,
          isOccupied: !!booking,
          guestName: booking?.guestName || null,
          guestPhone: booking?.guestPhone || null,
          guestEmail: booking?.guestEmail || null,
          checkInDate: booking?.checkInDate || null
        };
      });
      
      res.json(bedsWithDetails);
    } catch (error) {
      console.error('Error fetching detailed beds:', error);
      res.status(500).json({ message: 'Failed to fetch detailed beds' });
    }
  });

  app.get('/api/beds/available/:roomId', isAuthenticated, async (req, res) => {
    try {
      const { roomId } = req.params;
      const beds = await storage.getAvailableBeds(roomId);
      res.json(beds);
    } catch (error) {
      console.error("Error fetching available beds:", error);
      res.status(500).json({ message: "Failed to fetch available beds" });
    }
  });

  app.get('/api/beds/vacant', isAuthenticated, async (req, res) => {
    try {
      const propertyId = req.query.propertyId as string;
      const vacantBeds = await storage.getVacantBeds(propertyId);
      res.json(vacantBeds);
    } catch (error) {
      console.error("Error fetching vacant beds:", error);
      res.status(500).json({ message: "Failed to fetch vacant beds" });
    }
  });

  app.get('/api/beds/:id', isAuthenticated, async (req, res) => {
    try {
      const bed = await storage.getBed(req.params.id);
      if (!bed) {
        return res.status(404).json({ message: "Bed not found" });
      }
      res.json(bed);
    } catch (error) {
      console.error("Error fetching bed:", error);
      res.status(500).json({ message: "Failed to fetch bed" });
    }
  });

  app.post('/api/beds', isAuthenticated, async (req, res) => {
    try {
      const data = insertBedSchema.parse(req.body);
      
      // Check if bed number already exists in the room
      const existingBeds = await storage.getBeds(data.roomId);
      const bedExists = existingBeds.some(bed => bed.bedNumber === data.bedNumber);
      
      if (bedExists) {
        return res.status(400).json({ message: `Bed ${data.bedNumber} already exists in this room` });
      }
      
      const bed = await storage.createBed(data);
      res.status(201).json(bed);
    } catch (error) {
      console.error("Error creating bed:", error);
      res.status(400).json({ message: "Failed to create bed" });
    }
  });

  app.patch('/api/beds/:id', isAuthenticated, async (req, res) => {
    try {
      const data = insertBedSchema.partial().parse(req.body);
      const bed = await storage.updateBed(req.params.id, data);
      res.json(bed);
    } catch (error) {
      console.error("Error updating bed:", error);
      res.status(400).json({ message: "Failed to update bed" });
    }
  });

  app.patch('/api/beds/:id/toggle-status', isAuthenticated, async (req, res) => {
    try {
      const bed = await storage.getBed(req.params.id);
      if (!bed) {
        return res.status(404).json({ message: "Bed not found" });
      }
      const updatedBed = await storage.updateBed(req.params.id, { isActive: !bed.isActive });
      res.json(updatedBed);
    } catch (error) {
      console.error("Error toggling bed status:", error);
      res.status(400).json({ message: "Failed to toggle bed status" });
    }
  });

  // Note: Beds are automatically created when rooms are created - but can also be added manually

  // Lead routes
  app.get('/api/leads', isAuthenticated, async (req, res) => {
    try {
      const leads = await storage.getLeads();
      res.json(leads);
    } catch (error) {
      console.error("Error fetching leads:", error);
      res.status(500).json({ message: "Failed to fetch leads" });
    }
  });

  app.get('/api/leads/status/:status', isAuthenticated, async (req, res) => {
    try {
      const leads = await storage.getLeadsByStatus(req.params.status);
      res.json(leads);
    } catch (error) {
      console.error("Error fetching leads by status:", error);
      res.status(500).json({ message: "Failed to fetch leads by status" });
    }
  });

  app.get('/api/leads/check-phone/:phone', isAuthenticated, async (req, res) => {
    try {
      const { phone } = req.params;
      
      // Add small delay to prevent race conditions during rapid form submissions
      await new Promise(resolve => setTimeout(resolve, 50));
      
      const existingLead = await db
        .select()
        .from(leads)
        .where(eq(leads.phone, phone))
        .limit(1);
      
      res.json({ 
        exists: existingLead.length > 0,
        lead: existingLead[0] || null
      });
    } catch (error) {
      console.error("Error checking phone number:", error);
      res.status(500).json({ message: "Failed to check phone number" });
    }
  });

  app.post('/api/leads', isAuthenticated, async (req: any, res) => {
    try {
      console.log('Raw request body:', req.body);
      
      // Convert visitDate string to Date object if it exists
      const bodyData = { ...req.body };
      if (bodyData.visitDate && typeof bodyData.visitDate === 'string') {
        bodyData.visitDate = new Date(bodyData.visitDate);
      }
      
      const data = insertLeadSchema.parse(bodyData);
      console.log('Parsed data from schema:', data);
      
      // Handle "none" propertyId by converting to null
      if (data.propertyId === 'none') {
        data.propertyId = null;
      }
      
      data.assignedTo = req.user.claims.sub;
      console.log('Final data being sent to storage:', data);
      
      // Final duplicate check right before creation
      const existingLead = await db
        .select()
        .from(leads)
        .where(eq(leads.phone, data.phone))
        .limit(1);
      
      if (existingLead.length > 0) {
        return res.status(409).json({ 
          message: "Phone number already exists",
          existingLead: existingLead[0]
        });
      }
      
      const lead = await storage.createLead(data);
      res.status(201).json(lead);
    } catch (error) {
      console.error("Error creating lead:", error);
      res.status(400).json({ message: "Failed to create lead" });
    }
  });

  app.patch('/api/leads/:id', isAuthenticated, async (req, res) => {
    try {
      const data = insertLeadSchema.partial().parse(req.body);
      const lead = await storage.updateLead(req.params.id, data);
      res.json(lead);
    } catch (error) {
      console.error("Error updating lead:", error);
      res.status(400).json({ message: "Failed to update lead" });
    }
  });

  app.put('/api/leads/:id', isAuthenticated, async (req, res) => {
    try {
      const data = insertLeadSchema.partial().parse(req.body);
      const lead = await storage.updateLead(req.params.id, data);
      res.json(lead);
    } catch (error) {
      console.error("Error updating lead:", error);
      res.status(400).json({ message: "Failed to update lead" });
    }
  });

  // Booking routes
  app.get('/api/bookings', isAuthenticated, async (req, res) => {
    try {
      const bookings = await storage.getBookings();
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      res.status(500).json({ message: "Failed to fetch bookings" });
    }
  });

  app.get('/api/bookings/active', isAuthenticated, async (req, res) => {
    try {
      const bookings = await storage.getActiveBookings();
      res.json(bookings);
    } catch (error) {
      console.error("Error fetching active bookings:", error);
      res.status(500).json({ message: "Failed to fetch active bookings" });
    }
  });

  app.post('/api/bookings', isAuthenticated, async (req, res) => {
    try {
      // Handle empty checkout date for non-day rent bookings
      const bodyData = { ...req.body };
      if (bodyData.checkOutDate === "") {
        bodyData.checkOutDate = null;
      }
      
      const data = insertBookingSchema.parse(bodyData);
      
      // CRITICAL: Comprehensive double-booking prevention
      if (!data.bedId) {
        return res.status(400).json({ message: "Bed ID is required for booking" });
      }

      // Use database transaction to prevent race conditions
      const result = await db.transaction(async (tx) => {
        // 1. Check if bed exists and get current status
        const bedQuery = await tx.select().from(beds).where(eq(beds.id, data.bedId!));
        const bed = bedQuery[0];
        if (!bed) {
          throw new Error("Bed not found");
        }

        // 2. Check if bed is already occupied
        if (bed.isOccupied) {
          throw new Error("Bed is already occupied");
        }

        // 3. Double-check: Verify no active booking exists for this bed
        const existingBookingQuery = await tx
          .select()
          .from(bookings)
          .where(and(
            eq(bookings.bedId, data.bedId!),
            eq(bookings.status, 'active')
          ));
        const existingBooking = existingBookingQuery[0];

        if (existingBooking) {
          throw new Error("Bed already has an active booking");
        }

        // 4. Verify room capacity hasn't been exceeded
        const roomQuery = await tx.select().from(rooms).where(eq(rooms.id, data.roomId));
        const room = roomQuery[0];
        if (!room) {
          throw new Error("Room not found");
        }

        if (room.occupiedBeds >= room.totalBeds) {
          throw new Error("Room is at full capacity");
        }

        // 5. Create booking first
        const [newBooking] = await tx.insert(bookings).values(data).returning();

        // 6. Update bed status atomically
        await tx
          .update(beds)
          .set({ isOccupied: true, updatedAt: new Date() })
          .where(eq(beds.id, data.bedId!));

        // 7. Update room occupancy count
        await tx
          .update(rooms)
          .set({ 
            occupiedBeds: room.occupiedBeds + 1,
            updatedAt: new Date()
          })
          .where(eq(rooms.id, data.roomId));

        return newBooking;
      });

      res.status(201).json(result);
    } catch (error) {
      console.error("Error creating booking:", error);
      const message = error instanceof Error ? error.message : "Failed to create booking";
      res.status(400).json({ message });
    }
  });

  app.patch('/api/bookings/:id', isAuthenticated, async (req, res) => {
    try {
      const data = insertBookingSchema.partial().parse(req.body);
      
      // Handle checkout process with bed release
      if (data.status === 'checked_out') {
        const currentBooking = await storage.getBooking(req.params.id);
        if (!currentBooking) {
          return res.status(404).json({ message: "Booking not found" });
        }
        
        // Use transaction to ensure atomicity
        const result = await db.transaction(async (tx) => {
          // Update booking status
          const [updatedBooking] = await tx
            .update(bookings)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(bookings.id, req.params.id))
            .returning();

          // Release the bed
          if (currentBooking.bedId) {
            await tx
              .update(beds)
              .set({ isOccupied: false, updatedAt: new Date() })
              .where(eq(beds.id, currentBooking.bedId));

            // Update room occupancy count
            const roomQuery = await tx.select().from(rooms).where(eq(rooms.id, currentBooking.roomId));
            const room = roomQuery[0];
            if (room && room.occupiedBeds > 0) {
              await tx
                .update(rooms)
                .set({ 
                  occupiedBeds: room.occupiedBeds - 1,
                  updatedAt: new Date()
                })
                .where(eq(rooms.id, currentBooking.roomId));
            }
          }

          return updatedBooking;
        });
        
        return res.json(result);
      }
      
      // Regular booking update
      const booking = await storage.updateBooking(req.params.id, data);
      res.json(booking);
    } catch (error) {
      console.error("Error updating booking:", error);
      res.status(400).json({ message: "Failed to update booking" });
    }
  });

  // Checkout notice endpoint - guest gives 30-day notice
  app.post('/api/bookings/:id/notice', isAuthenticated, async (req, res) => {
    try {
      const { noticeDate } = req.body;
      const bookingId = req.params.id;
      
      const booking = await storage.updateBooking(bookingId, {
        status: 'checkout_notice',
        noticeDate: noticeDate
      });
      
      res.json(booking);
    } catch (error) {
      console.error("Error updating booking notice:", error);
      res.status(400).json({ message: "Failed to update notice" });
    }
  });

  // Process checkout with refund calculation
  app.post('/api/bookings/:id/checkout', isAuthenticated, async (req, res) => {
    try {
      const data = checkoutBookingSchema.parse(req.body);
      const bookingId = req.params.id;
      
      const currentBooking = await storage.getBooking(bookingId);
      if (!currentBooking) {
        return res.status(404).json({ message: "Booking not found" });
      }
      
      // Calculate refund based on 30-day notice policy
      const securityDeposit = parseFloat(currentBooking.securityDeposit);
      const monthlyRent = parseFloat(currentBooking.monthlyRent);
      let refundAmount = 0;
      let isSecurityDepositDeducted = false;
      let unservedNoticeDays = 0;
      let rentForUnservedDays = 0;
      let refundReason = "Full refund - 30+ days notice given";
      
      if (currentBooking.noticeDate) {
        // Calculate days between notice and actual checkout
        const noticeDays = Math.floor((data.actualCheckoutDate.getTime() - new Date(currentBooking.noticeDate).getTime()) / (1000 * 60 * 60 * 24));
        
        if (noticeDays >= 30) {
          // 30+ days notice - full refund
          refundAmount = securityDeposit;
          refundReason = `Full refund - ${noticeDays} days notice given`;
        } else {
          // Less than 30 days notice - deduct rent for unserved days from security deposit
          unservedNoticeDays = 30 - noticeDays;
          rentForUnservedDays = (monthlyRent / 30) * unservedNoticeDays; // Daily rent * unserved days
          refundAmount = securityDeposit - rentForUnservedDays;
          isSecurityDepositDeducted = rentForUnservedDays > 0;
          refundReason = `Partial refund - Only ${noticeDays} days notice given. ${unservedNoticeDays} days rent (₹${rentForUnservedDays.toFixed(2)}) deducted from security deposit`;
        }
      } else {
        // No notice given - charge full 30 days rent from security deposit
        unservedNoticeDays = 30;
        rentForUnservedDays = monthlyRent; // Full month rent
        refundAmount = securityDeposit - rentForUnservedDays;
        isSecurityDepositDeducted = true;
        refundReason = `Partial refund - No notice given. 30 days rent (₹${rentForUnservedDays.toFixed(2)}) deducted from security deposit`;
      }
      
      // Ensure refund is not negative
      refundAmount = Math.max(0, refundAmount);
      
      // Use transaction to ensure atomicity
      const result = await db.transaction(async (tx) => {
        // Update booking with checkout details
        const [updatedBooking] = await tx
          .update(bookings)
          .set({
            status: 'checked_out',
            actualCheckoutDate: data.actualCheckoutDate.toISOString().split('T')[0],
            refundAmount: refundAmount.toString(),
            refundReason: data.refundReason || refundReason,
            isSecurityDepositDeducted,
            unservedNoticeDays,
            rentForUnservedDays: rentForUnservedDays.toString(),
            updatedAt: new Date()
          })
          .where(eq(bookings.id, bookingId))
          .returning();

        // Release the bed
        if (currentBooking.bedId) {
          await tx
            .update(beds)
            .set({ isOccupied: false, updatedAt: new Date() })
            .where(eq(beds.id, currentBooking.bedId));

          // Update room occupancy count
          const roomQuery = await tx.select().from(rooms).where(eq(rooms.id, currentBooking.roomId));
          const room = roomQuery[0];
          if (room && room.occupiedBeds > 0) {
            await tx
              .update(rooms)
              .set({ 
                occupiedBeds: room.occupiedBeds - 1,
                updatedAt: new Date()
              })
              .where(eq(rooms.id, currentBooking.roomId));
          }
        }

        return updatedBooking;
      });
      
      res.json({
        ...result,
        refundCalculation: {
          originalDeposit: parseFloat(currentBooking.securityDeposit),
          monthlyRent: monthlyRent,
          unservedNoticeDays: unservedNoticeDays,
          rentForUnservedDays: rentForUnservedDays,
          finalRefund: refundAmount,
          isSecurityDepositDeducted,
          refundReason
        }
      });
    } catch (error) {
      console.error("Error processing checkout:", error);
      res.status(400).json({ message: "Failed to process checkout" });
    }
  });

  // Payment routes
  app.get('/api/payments', isAuthenticated, async (req, res) => {
    try {
      const bookingId = req.query.bookingId as string;
      const payments = await storage.getPayments(bookingId);
      res.json(payments);
    } catch (error) {
      console.error("Error fetching payments:", error);
      res.status(500).json({ message: "Failed to fetch payments" });
    }
  });

  app.post('/api/payments', isAuthenticated, async (req: any, res) => {
    try {
      const data = insertPaymentSchema.parse(req.body);
      data.collectedBy = req.user.claims.sub;
      const payment = await storage.createPayment(data);
      
      // Mark the invoice as manually collected if this is an invoice payment
      if (data.invoiceId && data.paymentType === 'invoice_payment') {
        await storage.markInvoiceAsManuallyCollected(data.invoiceId);
        console.log(`[DEBUG] Marked invoice ${data.invoiceId} as manually collected`);
      }
      
      res.status(201).json(payment);
    } catch (error) {
      console.error("Error creating payment:", error);
      res.status(400).json({ message: "Failed to create payment" });
    }
  });

  // Complaint routes
  app.get('/api/complaints', isAuthenticated, async (req, res) => {
    try {
      const complaints = await storage.getComplaints();
      res.json(complaints);
    } catch (error) {
      console.error("Error fetching complaints:", error);
      res.status(500).json({ message: "Failed to fetch complaints" });
    }
  });

  app.get('/api/complaints/status/:status', isAuthenticated, async (req, res) => {
    try {
      const complaints = await storage.getComplaintsByStatus(req.params.status);
      res.json(complaints);
    } catch (error) {
      console.error("Error fetching complaints by status:", error);
      res.status(500).json({ message: "Failed to fetch complaints by status" });
    }
  });

  app.post('/api/complaints', isAuthenticated, async (req: any, res) => {
    try {
      const data = insertComplaintSchema.parse(req.body);
      data.assignedTo = req.user.claims.sub;
      const complaint = await storage.createComplaint(data);
      res.status(201).json(complaint);
    } catch (error) {
      console.error("Error creating complaint:", error);
      res.status(400).json({ message: "Failed to create complaint" });
    }
  });

  app.patch('/api/complaints/:id', isAuthenticated, async (req, res) => {
    try {
      const data = insertComplaintSchema.partial().parse(req.body);
      const complaint = await storage.updateComplaint(req.params.id, data);
      res.json(complaint);
    } catch (error) {
      console.error("Error updating complaint:", error);
      res.status(400).json({ message: "Failed to update complaint" });
    }
  });

  // Invoice routes
  app.get('/api/invoices', isAuthenticated, async (req, res) => {
    try {
      const { propertyId } = req.query;
      let invoices;
      
      if (propertyId) {
        invoices = await storage.getInvoicesByProperty(propertyId as string);
      } else {
        invoices = await storage.getInvoices();
      }
      
      // Include invoice items with each invoice for detailed breakdown
      const invoicesWithItems = await Promise.all(
        invoices.map(async (invoice) => {
          const items = await storage.getInvoiceItems(invoice.id);
          return { ...invoice, items };
        })
      );
      
      res.json(invoicesWithItems);
    } catch (error) {
      console.error('Error fetching invoices:', error);
      res.status(500).json({ message: 'Failed to fetch invoices' });
    }
  });

  app.get('/api/invoices/by-phone/:phone', isAuthenticated, async (req, res) => {
    try {
      const { phone } = req.params;
      
      if (!phone || phone.length !== 10) {
        return res.status(400).json({ message: 'Valid 10-digit phone number is required' });
      }
      
      const invoices = await storage.getInvoicesByPhone(phone);
      
      // Include invoice items and calculate remaining amount after payments
      const invoicesWithItems = await Promise.all(
        invoices.map(async (invoice: any) => {
          const items = await storage.getInvoiceItems(invoice.id);
          
          // Calculate total payments made for this invoice
          const payments = await storage.getPaymentsByInvoice(invoice.id);
          const totalPaid = payments.reduce((sum: number, payment: any) => sum + parseFloat(payment.amount), 0);
          const originalAmount = parseFloat(invoice.totalAmount);
          const remainingAmount = Math.max(0, originalAmount - totalPaid);
          
          return { 
            ...invoice, 
            items,
            totalPaid: totalPaid.toFixed(2),
            remainingAmount: remainingAmount.toFixed(2),
            isFullyPaid: remainingAmount <= 0
          };
        })
      );
      
      res.json(invoicesWithItems);
    } catch (error) {
      console.error('Error fetching invoices by phone:', error);
      res.status(500).json({ message: 'Failed to fetch invoices by phone' });
    }
  });

  // Get invoices by guest name for payments
  app.get('/api/invoices/by-name/:name', isAuthenticated, async (req, res) => {
    try {
      const { name } = req.params;
      const decodedName = decodeURIComponent(name);
      const invoices = await storage.getInvoicesByName(decodedName);
      
      // Include invoice items and calculate remaining amount after payments
      const invoicesWithItems = await Promise.all(
        invoices.map(async (invoice: any) => {
          const items = await storage.getInvoiceItems(invoice.id);
          
          // Calculate total payments made for this invoice
          const payments = await storage.getPaymentsByInvoice(invoice.id);
          const totalPaid = payments.reduce((sum: number, payment: any) => sum + parseFloat(payment.amount), 0);
          const originalAmount = parseFloat(invoice.totalAmount);
          const remainingAmount = Math.max(0, originalAmount - totalPaid);
          
          return { 
            ...invoice, 
            items,
            totalPaid: totalPaid.toFixed(2),
            remainingAmount: remainingAmount.toFixed(2),
            isFullyPaid: remainingAmount <= 0
          };
        })
      );
      
      res.json(invoicesWithItems);
    } catch (error) {
      console.error('Error fetching invoices by name:', error);
      res.status(500).json({ message: 'Failed to fetch invoices by name' });
    }
  });

  // Get invoices by property with optional search term  
  app.get('/api/invoices/by-property/:propertyId', isAuthenticated, async (req, res) => {
    try {
      const { propertyId } = req.params;
      const { search } = req.query;
      const searchTerm = search ? decodeURIComponent(search as string) : undefined;
      const invoices = await storage.getInvoicesByPropertyWithSearch(propertyId, searchTerm);
      
      // Include invoice items and calculate remaining amount after payments
      const invoicesWithItems = await Promise.all(
        invoices.map(async (invoice: any) => {
          const items = await storage.getInvoiceItems(invoice.id);
          
          // Calculate total payments made for this invoice
          const payments = await storage.getPaymentsByInvoice(invoice.id);
          const totalPaid = payments.reduce((sum: number, payment: any) => sum + parseFloat(payment.amount), 0);
          const originalAmount = parseFloat(invoice.totalAmount);
          const remainingAmount = Math.max(0, originalAmount - totalPaid);
          
          return { 
            ...invoice, 
            items,
            totalPaid: totalPaid.toFixed(2),
            remainingAmount: remainingAmount.toFixed(2),
            isFullyPaid: remainingAmount <= 0
          };
        })
      );
      
      res.json(invoicesWithItems);
    } catch (error) {
      console.error('Error fetching invoices by property:', error);
      res.status(500).json({ message: 'Failed to fetch invoices by property' });
    }
  });

  app.get('/api/invoices/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const invoice = await storage.getInvoiceById(id);
      
      if (!invoice) {
        return res.status(404).json({ message: 'Invoice not found' });
      }
      
      const items = await storage.getInvoiceItems(id);
      res.json({ ...invoice, items });
    } catch (error) {
      console.error('Error fetching invoice:', error);
      res.status(500).json({ message: 'Failed to fetch invoice' });
    }
  });

  app.post('/api/invoices/generate', isAuthenticated, async (req, res) => {
    try {
      const { propertyId, month } = req.body;
      
      if (!propertyId || !month) {
        return res.status(400).json({ message: 'Property ID and month are required' });
      }
      
      const invoices = await storage.generateCustomerInvoices(propertyId, month);
      res.status(201).json({ 
        message: `Generated ${invoices.length} customer invoices`,
        invoices,
        count: invoices.length
      });
    } catch (error) {
      console.error('Error generating customer invoices:', error);
      res.status(500).json({ message: 'Failed to generate customer invoices' });
    }
  });

  // Invoice preview endpoint (before actual generation)
  app.post('/api/invoices/preview', isAuthenticated, async (req, res) => {
    try {
      const { propertyId, month } = req.body;
      
      if (!propertyId || !month) {
        return res.status(400).json({ message: 'Property ID and month are required' });
      }
      
      const preview = await storage.previewCustomerInvoices(propertyId, month);
      res.json(preview);
    } catch (error) {
      console.error('Error generating invoice preview:', error);
      res.status(500).json({ message: 'Failed to generate invoice preview' });
    }
  });

  app.patch('/api/invoices/:id/status', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      if (!['draft', 'sent', 'paid', 'overdue'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
      }
      
      const updatedInvoice = await storage.updateInvoiceStatus(id, status);
      res.json(updatedInvoice);
    } catch (error) {
      console.error('Error updating invoice status:', error);
      res.status(500).json({ message: 'Failed to update invoice status' });
    }
  });

  // Manual invoice creation route
  app.post('/api/invoices/manual', isAuthenticated, async (req, res) => {
    try {
      const { bookingId, month } = req.body;
      
      console.log('[DEBUG Backend] Manual invoice request:', { bookingId, month });
      
      if (!bookingId || !month) {
        return res.status(400).json({ message: 'Booking ID and month are required' });
      }
      
      // Validate month format (YYYY-MM)
      if (!/^\d{4}-\d{2}$/.test(month)) {
        return res.status(400).json({ message: 'Month must be in YYYY-MM format' });
      }
      
      const invoice = await storage.createManualInvoice(bookingId, month);
      res.status(201).json(invoice);
    } catch (error) {
      console.error('Error creating manual invoice:', error);
      res.status(500).json({ message: 'Failed to create manual invoice' });
    }
  });

  // Electricity Charges routes
  app.get('/api/electricity-charges', isAuthenticated, async (req, res) => {
    try {
      const { roomId } = req.query;
      let charges;
      
      if (roomId) {
        charges = await storage.getElectricityChargesByRoom(roomId as string);
      } else {
        charges = await storage.getElectricityCharges();
      }
      
      res.json(charges);
    } catch (error) {
      console.error('Error fetching electricity charges:', error);
      res.status(500).json({ message: 'Failed to fetch electricity charges' });
    }
  });

  app.post('/api/electricity-charges', isAuthenticated, async (req, res) => {
    try {
      const chargeData = req.body;
      const newCharge = await storage.createElectricityCharge(chargeData);
      res.status(201).json(newCharge);
    } catch (error) {
      console.error('Error creating electricity charge:', error);
      res.status(500).json({ message: 'Failed to create electricity charge' });
    }
  });

  app.put('/api/electricity-charges/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const updatedCharge = await storage.updateElectricityCharge(id, updates);
      res.json(updatedCharge);
    } catch (error) {
      console.error('Error updating electricity charge:', error);
      res.status(500).json({ message: 'Failed to update electricity charge' });
    }
  });

  // Meter readings routes
  app.get('/api/meter-readings', isAuthenticated, async (req, res) => {
    try {
      const readings = await storage.getMeterReadings();
      res.json(readings);
    } catch (error) {
      console.error("Error fetching meter readings:", error);
      res.status(500).json({ message: "Failed to fetch meter readings" });
    }
  });

  app.post('/api/meter-readings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertMeterReadingSchema.parse({ ...req.body, uploadedBy: userId });
      
      // Check for duplicate entries for the same property, meter, and period
      const duplicateCheck = await storage.checkDuplicateMeterReading(
        data.propertyId, 
        data.meterNumber, 
        data.readingPeriod,
        data.roomId || undefined
      );
      
      if (duplicateCheck.isDuplicate) {
        return res.status(400).json({ 
          message: duplicateCheck.message,
          conflictType: duplicateCheck.conflictType,
          existingEntry: duplicateCheck.existingEntry
        });
      }
      
      const reading = await storage.createMeterReading(data);
      res.status(201).json(reading);
    } catch (error) {
      console.error("Error creating meter reading:", error);
      res.status(400).json({ message: "Failed to create meter reading" });
    }
  });

  app.patch('/api/meter-readings/:id/process', isAuthenticated, async (req, res) => {
    try {
      const reading = await storage.processMeterReading(req.params.id);
      if (!reading) {
        return res.status(404).json({ message: "Meter reading not found" });
      }
      res.json(reading);
    } catch (error) {
      console.error("Error processing meter reading:", error);
      res.status(500).json({ message: "Failed to process meter reading" });
    }
  });

  app.delete('/api/meter-readings/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Check if meter reading can be deleted
      const canDelete = await storage.canDeleteMeterReading(id);
      
      if (!canDelete.canDelete) {
        return res.status(400).json({ 
          message: canDelete.reason,
          hasInvoices: canDelete.hasInvoices 
        });
      }
      
      // Delete the meter reading
      const deleted = await storage.deleteMeterReading(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Meter reading not found" });
      }
      
      res.json({ message: "Meter reading deleted successfully" });
    } catch (error) {
      console.error("Error deleting meter reading:", error);
      res.status(500).json({ message: "Failed to delete meter reading" });
    }
  });

  // Object storage routes for file uploads
  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    try {
      const { ObjectStorageService } = await import("./objectStorage");
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // Guest import endpoint
  app.post("/api/guests/import", isAuthenticated, async (req, res) => {
    try {
      const { fileUrl } = req.body;
      if (!fileUrl) {
        return res.status(400).json({ error: "File URL is required" });
      }

      // Download and parse the Excel file
      const response = await fetch(fileUrl);
      if (!response.ok) {
        throw new Error("Failed to download file");
      }

      const buffer = await response.arrayBuffer();
      const csvText = Buffer.from(buffer).toString('utf-8');
      const lines = csvText.split('\n').filter(line => line.trim());
      
      if (lines.length <= 1) {
        return res.status(400).json({ error: "No data found in file" });
      }

      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      const dataRows = lines.slice(1);

      let successful = 0;
      let failed = 0;
      const errors: string[] = [];

      for (let i = 0; i < dataRows.length; i++) {
        try {
          const values = dataRows[i].split(',').map(v => v.trim().replace(/"/g, ''));
          
          if (values.length < headers.length) {
            errors.push(`Row ${i + 2}: Insufficient data columns`);
            failed++;
            continue;
          }

          // Map CSV columns to booking data
          const bookingData = {
            guestName: values[0] || '',
            guestPhone: values[1] || '',
            guestEmail: values[2] || '',
            guestAddress: values[3] || '',
            permanentAddress: values[4] || '',
            emergencyContactName: values[5] || '',
            emergencyContactPhone: values[6] || '',
            idProofType: values[7] || '',
            idProofNumber: values[8] || '',
            checkInDate: values[11] || '',
            monthlyRent: values[12] || '0',
            securityDeposit: values[13] || '0',
            advanceAmount: values[14] || '0'
          };

          // Validate required fields
          if (!bookingData.guestName || !bookingData.guestPhone || !bookingData.checkInDate) {
            errors.push(`Row ${i + 2}: Missing required fields (name, phone, or check-in date)`);
            failed++;
            continue;
          }

          // Find property and room by name/number
          const properties = await storage.getProperties();
          const propertyName = values[9] || '';
          const roomNumber = values[10] || '';
          
          const property = properties.find((p: any) => 
            p.name.toLowerCase() === propertyName.toLowerCase()
          );
          
          if (!property) {
            errors.push(`Row ${i + 2}: Property "${propertyName}" not found`);
            failed++;
            continue;
          }

          const rooms = await storage.getRooms();
          const room = rooms.find((r: any) => 
            r.propertyId === property.id && r.roomNumber === roomNumber
          );

          if (!room) {
            errors.push(`Row ${i + 2}: Room "${roomNumber}" not found in property "${propertyName}"`);
            failed++;
            continue;
          }

          // Create booking
          await storage.createBooking({
            ...bookingData,
            propertyId: property.id,
            roomId: room.id,
            status: 'active'
          });

          successful++;
        } catch (error) {
          errors.push(`Row ${i + 2}: ${error instanceof Error ? error.message : 'Unknown error'}`);
          failed++;
        }
      }

      res.json({
        total: dataRows.length,
        successful,
        failed,
        errors: errors.slice(0, 10) // Limit to first 10 errors
      });

    } catch (error) {
      console.error("Error importing guests:", error);
      res.status(500).json({ error: "Failed to import guests" });
    }
  });

  // Duplicate endpoint removed - using the one positioned before parameterized routes

  // CRITICAL: Bed availability validation endpoint with double-booking prevention
  app.get('/api/beds/validate/:bedId', isAuthenticated, async (req, res) => {
    try {
      const { bedId } = req.params;
      
      // Check if bed exists
      const bed = await storage.getBed(bedId);
      if (!bed) {
        return res.status(404).json({ 
          available: false, 
          reason: "Bed not found" 
        });
      }

      // Check if bed is marked as occupied
      if (bed.isOccupied) {
        return res.status(200).json({ 
          available: false, 
          reason: "Bed is already occupied" 
        });
      }

      // Double-check: Verify no active booking exists for this bed
      const activeBookings = await storage.getActiveBookings();
      const existingBooking = activeBookings.find((booking: any) => booking.bedId === bedId);
      
      if (existingBooking) {
        return res.status(200).json({ 
          available: false, 
          reason: "Bed already has an active booking",
          bookingId: existingBooking.id
        });
      }

      // Verify room capacity and maintenance status
      const room = await storage.getRoom(bed.roomId);
      if (!room) {
        return res.status(200).json({ 
          available: false, 
          reason: "Room not found" 
        });
      }

      // Check if room is under maintenance
      if (!room.isActive) {
        return res.status(200).json({ 
          available: false, 
          reason: "Room is under maintenance" 
        });
      }

      if (room.occupiedBeds >= room.totalBeds) {
        return res.status(200).json({ 
          available: false, 
          reason: "Room is at full capacity" 
        });
      }

      res.json({ 
        available: true, 
        bed,
        room: {
          id: room.id,
          roomNumber: room.roomNumber,
          occupiedBeds: room.occupiedBeds,
          totalBeds: room.totalBeds
        }
      });
    } catch (error) {
      console.error('Error validating bed availability:', error);
      res.status(500).json({ 
        available: false, 
        reason: 'Server error while validating bed availability' 
      });
    }
  });

  // Communication routes
  app.get('/api/communications', isAuthenticated, async (req, res) => {
    try {
      const communications = await storage.getCommunications();
      res.json(communications);
    } catch (error) {
      console.error("Error fetching communications:", error);
      res.status(500).json({ message: "Failed to fetch communications" });
    }
  });

  app.post('/api/communications/send', isAuthenticated, async (req, res) => {
    try {
      const { recipientType, recipientId, messageType, content, phone, name } = req.body;
      
      const recipient = {
        id: recipientId,
        name: name,
        phone: phone,
        type: recipientType
      };

      const success = await messagingService.sendMessage(recipient, messageType, content);
      
      if (success) {
        res.json({ success: true, message: "Message sent successfully" });
      } else {
        res.status(500).json({ success: false, message: "Failed to send message" });
      }
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  app.post('/api/communications/booking-confirmation/:bookingId', isAuthenticated, async (req, res) => {
    try {
      const { bookingId } = req.params;
      const success = await messagingService.sendBookingConfirmation(bookingId);
      
      if (success) {
        res.json({ success: true, message: "Booking confirmation sent" });
      } else {
        res.status(500).json({ success: false, message: "Failed to send confirmation" });
      }
    } catch (error) {
      console.error("Error sending booking confirmation:", error);
      res.status(500).json({ message: "Failed to send booking confirmation" });
    }
  });

  app.post('/api/communications/payment-reminder/:bookingId', isAuthenticated, async (req, res) => {
    try {
      const { bookingId } = req.params;
      const { amount, dueDate } = req.body;
      
      const success = await messagingService.sendPaymentReminder(
        bookingId,
        parseFloat(amount),
        new Date(dueDate)
      );
      
      if (success) {
        res.json({ success: true, message: "Payment reminder sent" });
      } else {
        res.status(500).json({ success: false, message: "Failed to send reminder" });
      }
    } catch (error) {
      console.error("Error sending payment reminder:", error);
      res.status(500).json({ message: "Failed to send payment reminder" });
    }
  });

  // Message template routes
  app.get('/api/message-templates', isAuthenticated, async (req, res) => {
    try {
      const templates = await storage.getMessageTemplates();
      res.json(templates);
    } catch (error) {
      console.error("Error fetching message templates:", error);
      res.status(500).json({ message: "Failed to fetch templates" });
    }
  });

  app.post('/api/message-templates', isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as any)?.claims?.sub;
      const templateData = { ...req.body, createdBy: userId };
      
      const template = await storage.createMessageTemplate(templateData);
      res.status(201).json(template);
    } catch (error) {
      console.error("Error creating message template:", error);
      res.status(500).json({ message: "Failed to create template" });
    }
  });

  app.put('/api/message-templates/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const template = await storage.updateMessageTemplate(id, req.body);
      res.json(template);
    } catch (error) {
      console.error("Error updating message template:", error);
      res.status(500).json({ message: "Failed to update template" });
    }
  });

  // Twilio webhook for message status updates
  app.post('/webhook/twilio/status', async (req, res) => {
    try {
      const { MessageSid, MessageStatus, Timestamp } = req.body;
      
      if (MessageSid && MessageStatus) {
        await messagingService.updateMessageStatus(
          MessageSid,
          MessageStatus.toLowerCase(),
          Timestamp ? new Date(Timestamp) : undefined
        );
      }
      
      res.status(200).send('OK');
    } catch (error) {
      console.error("Error processing Twilio webhook:", error);
      res.status(500).send('Error');
    }
  });

  // Bed transfer routes
  app.get('/api/bed-transfers', isAuthenticated, async (req, res) => {
    try {
      const bookingId = req.query.bookingId as string | undefined;
      const bedTransfers = await storage.getBedTransfers(bookingId);
      res.json(bedTransfers);
    } catch (error) {
      console.error("Error fetching bed transfers:", error);
      res.status(500).json({ message: "Failed to fetch bed transfers" });
    }
  });

  app.get('/api/bed-transfers/available-beds/:currentBedId/:propertyId', isAuthenticated, async (req, res) => {
    try {
      const { currentBedId, propertyId } = req.params;
      const availableBeds = await storage.getAvailableBedsForTransfer(currentBedId, propertyId);
      res.json(availableBeds);
    } catch (error) {
      console.error("Error fetching available beds for transfer:", error);
      res.status(500).json({ message: "Failed to fetch available beds" });
    }
  });

  app.post('/api/bed-transfers', isAuthenticated, async (req, res) => {
    try {
      const transferData = {
        ...req.body,
        transferredBy: (req.user as any)?.claims?.sub || (req.user as any)?.id
      };
      
      const bedTransfer = await storage.processGuestBedTransfer(transferData);
      res.json(bedTransfer);
    } catch (error) {
      console.error("Error processing bed transfer:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Failed to process bed transfer" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
