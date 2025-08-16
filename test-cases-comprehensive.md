# Comprehensive Test Cases for HostelHub Management System

## System Overview
HostelHub is a comprehensive hostel management system with lead management, bookings, receipts, complaints, dashboard analytics, vacancy tracking, electricity billing, guest bed shifting, vehicle tracking, and day rent billing capabilities.

## Test Cases by Module

### 1. Authentication & User Management
#### TC-AUTH-001: User Login
- **Objective**: Verify user can login successfully via Replit Auth
- **Steps**: 
  1. Navigate to application
  2. Click login if not authenticated
  3. Complete Replit Auth flow
- **Expected**: User successfully authenticated and redirected to dashboard

#### TC-AUTH-002: Session Persistence
- **Objective**: Verify user session persists across page refreshes
- **Steps**:
  1. Login successfully
  2. Refresh page
  3. Navigate between different pages
- **Expected**: User remains authenticated without re-login

### 2. Property Management
#### TC-PROP-001: View Property List
- **Objective**: Verify properties are displayed correctly
- **Steps**:
  1. Navigate to properties page
  2. View property list
- **Expected**: All properties shown with correct details (name, address, total rooms, etc.)

#### TC-PROP-002: Property Statistics
- **Objective**: Verify property statistics accuracy
- **Steps**:
  1. Navigate to dashboard
  2. View property statistics
- **Expected**: Accurate occupancy rates, total properties count, revenue metrics

### 3. Room Management
#### TC-ROOM-001: View Rooms List
- **Objective**: Verify rooms are displayed with correct information
- **Steps**:
  1. Navigate to rooms page
  2. View room listings
- **Expected**: Rooms shown with number, type, floor, occupancy status, rent details

#### TC-ROOM-002: Room Availability Accuracy
- **Objective**: Verify room availability counts are accurate
- **Steps**:
  1. Navigate to rooms page
  2. Check available bed counts
  3. Cross-reference with actual bed occupancy
- **Expected**: Available bed counts match actual unoccupied beds

#### TC-ROOM-003: Floor Management
- **Objective**: Verify floor field is properly managed
- **Steps**:
  1. Create/edit room
  2. Select floor (Ground to 6th Floor)
  3. Save and verify
- **Expected**: Floor information correctly saved and displayed

#### TC-ROOM-004: Room Pagination
- **Objective**: Verify pagination works correctly
- **Steps**:
  1. Navigate to rooms page
  2. Test pagination controls (10-100 items per page)
  3. Test page navigation
- **Expected**: Pagination functions correctly, filters reset appropriately

### 4. Bed Management
#### TC-BED-001: Automatic Bed Creation
- **Objective**: Verify beds are automatically created when rooms are added
- **Steps**:
  1. Create a new room with specified bed count
  2. Check bed master for auto-generated beds
- **Expected**: Beds automatically created with proper numbering (B1, B2, etc.)

#### TC-BED-002: Bed Availability Filtering
- **Objective**: Verify bed dropdowns only show available beds
- **Steps**:
  1. Open check-in form
  2. Select property and room
  3. Check bed dropdown options
- **Expected**: Only truly available beds appear in dropdown

#### TC-BED-003: Bed Master Pagination
- **Objective**: Verify bed master pagination system
- **Steps**:
  1. Navigate to bed master
  2. Test table view pagination (10-100 items)
  3. Test card view pagination (6-48 items)
  4. Test filter reset functionality
- **Expected**: Pagination works in both views with proper filter reset

### 5. Lead Management
#### TC-LEAD-001: Lead Creation
- **Objective**: Verify leads can be created successfully
- **Steps**:
  1. Navigate to leads page
  2. Create new lead with required information
  3. Save lead
- **Expected**: Lead created successfully with proper validation

#### TC-LEAD-002: Duplicate Phone Prevention
- **Objective**: Verify duplicate phone numbers are prevented
- **Steps**:
  1. Create lead with phone number
  2. Attempt to create another lead with same phone
- **Expected**: System prevents duplicate and shows error message

#### TC-LEAD-003: Lead to Booking Conversion
- **Objective**: Verify lead conversion to booking works
- **Steps**:
  1. Open check-in form
  2. Select existing lead
  3. Complete booking process
- **Expected**: Lead information auto-populated, lead status updated to 'converted'

### 6. Guest Check-in & Booking Management
#### TC-CHECKIN-001: Manual Guest Check-in
- **Objective**: Verify manual guest check-in process
- **Steps**:
  1. Open check-in modal
  2. Select "Manual Entry (No Lead)"
  3. Fill guest information (name, phone, email, DOB, profession)
  4. Select property, room, and bed
  5. Fill address information
  6. Add contact information (emergency, alternate)
  7. Add vehicle and ID verification details
  8. Set payment details
  9. Complete check-in
- **Expected**: Guest successfully checked in, bed marked occupied

#### TC-CHECKIN-002: Lead Conversion Check-in
- **Objective**: Verify check-in from existing lead
- **Steps**:
  1. Open check-in modal
  2. Select existing lead
  3. Verify auto-populated information
  4. Complete remaining fields
  5. Complete check-in
- **Expected**: Lead data auto-filled, successful booking creation

#### TC-CHECKIN-003: Form Layout and User Experience
- **Objective**: Verify check-in form layout is user-friendly
- **Steps**:
  1. Open check-in modal
  2. Check form fits within screen
  3. Verify horizontal layout organization
  4. Test form sections (4 rows: lead/room, guest info, address/contact, vehicle/ID)
- **Expected**: Form displays properly without excessive scrolling

#### TC-CHECKIN-004: Date of Birth and Profession Fields
- **Objective**: Verify new DOB and profession fields work correctly
- **Steps**:
  1. Open check-in form
  2. Enter date of birth using date picker
  3. Select profession from dropdown
  4. Complete check-in
- **Expected**: DOB and profession saved correctly in database

#### TC-CHECKIN-005: Day Rent Booking
- **Objective**: Verify day rent functionality works
- **Steps**:
  1. Open check-in form
  2. Enable "Day Rent Booking" checkbox
  3. Verify payment calculation uses day rate
  4. Complete booking
- **Expected**: Day rent applied, visual indicators show daily billing mode

#### TC-CHECKIN-006: Bed Availability Validation
- **Objective**: Verify bed availability is validated in real-time
- **Steps**:
  1. Select property and room
  2. Try to select unavailable bed
  3. Check validation response
- **Expected**: System prevents unavailable bed selection, shows appropriate error

### 7. Booking Management
#### TC-BOOK-001: Active Bookings Display
- **Objective**: Verify active bookings are displayed correctly
- **Steps**:
  1. Navigate to bookings page
  2. View active bookings list
- **Expected**: All active bookings shown with guest details, room info, payment status

#### TC-BOOK-002: Booking Status Management
- **Objective**: Verify booking status transitions
- **Steps**:
  1. Create booking
  2. Test status changes (active, checked-out, cancelled)
- **Expected**: Status updates correctly reflected in system

#### TC-BOOK-003: Double Booking Prevention
- **Objective**: Verify system prevents double booking of beds
- **Steps**:
  1. Book a specific bed
  2. Attempt to book same bed again
- **Expected**: System prevents double booking with transaction-based validation

### 8. Guest Bed Transfer System
#### TC-TRANSFER-001: Intra-Property Transfer
- **Objective**: Verify guest can be transferred within same property
- **Steps**:
  1. Navigate to bed transfers
  2. Select active guest
  3. Choose destination bed in same property
  4. Set transfer date
  5. Complete transfer
- **Expected**: Guest transferred successfully, rent pro-rated, history recorded

#### TC-TRANSFER-002: Cross-Property Transfer
- **Objective**: Verify guest transfer between properties
- **Steps**:
  1. Open transfer form
  2. Select guest
  3. Choose different destination property
  4. Select room and bed
  5. Complete transfer
- **Expected**: Cross-property transfer successful with proper calculations

#### TC-TRANSFER-003: Transfer History Tracking
- **Objective**: Verify transfer history is maintained
- **Steps**:
  1. Complete several transfers
  2. View transfer history
  3. Apply filters (property, guest name, room number)
- **Expected**: Complete transfer history with filtering capabilities

### 9. Payment & Billing
#### TC-PAY-001: Monthly Rent Calculation
- **Objective**: Verify monthly rent calculations are accurate
- **Steps**:
  1. Create booking with monthly rent
  2. Verify total calculation (rent + security deposit)
- **Expected**: Accurate payment calculations

#### TC-PAY-002: Day Rent Calculation
- **Objective**: Verify day rent calculations
- **Steps**:
  1. Enable day rent booking
  2. Verify daily rate calculation
- **Expected**: Day rent properly calculated and displayed

#### TC-PAY-003: Security Deposit Handling
- **Objective**: Verify security deposit management
- **Steps**:
  1. Set security deposit amount
  2. Complete booking
  3. Verify total amount includes deposit
- **Expected**: Security deposit properly added to total

### 10. Invoice Management
#### TC-INV-001: Manual Invoice Creation
- **Objective**: Verify manual invoice creation functionality
- **Steps**:
  1. Navigate to invoices
  2. Create manual invoice
  3. Select specific guests
  4. Generate invoice
- **Expected**: Manual invoice created, guests excluded from automated billing

#### TC-INV-002: Automated Invoice Generation
- **Objective**: Verify automated monthly invoice generation
- **Steps**:
  1. Wait for month-end processing
  2. Check generated invoices
  3. Verify guest exclusions for manual collection
- **Expected**: Automated invoices generated, manual collection guests excluded

### 11. Electricity Billing
#### TC-ELEC-001: Meter Reading Configuration
- **Objective**: Verify electricity billing methods
- **Steps**:
  1. Configure room electricity settings
  2. Test meter reading rate option
  3. Test room-specific rate option
  4. Test EB included in rent option
  5. Test fixed bimonthly charges option
- **Expected**: All four electricity billing methods work correctly

#### TC-ELEC-002: Bimonthly EB Charges
- **Objective**: Verify bimonthly fixed charges functionality
- **Steps**:
  1. Set room to bimonthly fixed charges
  2. Enter fixed amount
  3. Generate billing
- **Expected**: Fixed bimonthly charges applied correctly

### 12. Dashboard & Analytics
#### TC-DASH-001: Occupancy Rate Accuracy
- **Objective**: Verify dashboard occupancy calculations are accurate
- **Steps**:
  1. View dashboard statistics
  2. Cross-reference with actual bed occupancy
  3. Check total rent and vacant rent metrics
- **Expected**: Accurate occupancy percentages and rent calculations

#### TC-DASH-002: Property Statistics
- **Objective**: Verify property-level statistics
- **Steps**:
  1. View property statistics
  2. Check room counts, occupancy rates
  3. Verify revenue metrics
- **Expected**: Accurate property-level analytics

### 13. Search & Filtering
#### TC-SEARCH-001: Global Search Functionality
- **Objective**: Verify search works across modules
- **Steps**:
  1. Use search in various modules
  2. Test guest name search
  3. Test phone number search
  4. Test room number search
- **Expected**: Accurate search results across all modules

#### TC-SEARCH-002: Filter Reset Functionality
- **Objective**: Verify filters reset properly
- **Steps**:
  1. Apply filters in any module
  2. Change pagination settings
  3. Verify filters reset
- **Expected**: Filters reset when changing pages/pagination

### 14. Data Integrity & Validation
#### TC-DATA-001: Phone Number Validation
- **Objective**: Verify phone number validation across system
- **Steps**:
  1. Enter invalid phone numbers
  2. Test duplicate phone prevention
  3. Verify emergency contact validation
- **Expected**: Proper validation and error messages

#### TC-DATA-002: Database Consistency
- **Objective**: Verify database integrity maintained
- **Steps**:
  1. Perform multiple booking operations
  2. Check bed occupancy consistency
  3. Verify room availability accuracy
- **Expected**: Database remains consistent across operations

### 15. User Interface & Experience
#### TC-UI-001: Responsive Design
- **Objective**: Verify application works on different screen sizes
- **Steps**:
  1. Test on different screen resolutions
  2. Verify form layouts adapt properly
  3. Check horizontal form design
- **Expected**: Application responsive across screen sizes

#### TC-UI-002: Form Validation Messages
- **Objective**: Verify validation messages are clear and helpful
- **Steps**:
  1. Submit forms with missing required fields
  2. Enter invalid data
  3. Check error messages
- **Expected**: Clear, helpful validation messages displayed

## Test Data Requirements

### Sample Properties
- Property 1: "Vriksham" with multiple rooms (VRIR1, VRIR2, etc.)

### Sample Guests
- Various guest profiles with different professions
- Different contact information patterns
- Various address formats

### Sample Rooms
- Different room types (single, double, triple, quad, quintuple)
- Various floors (Ground to 6th Floor)
- Different rent configurations

## Regression Test Suite

### Critical Path Tests
1. User Authentication → Property Selection → Room Booking → Payment Processing
2. Lead Creation → Lead Conversion → Guest Check-in → Booking Management
3. Room Creation → Bed Auto-generation → Availability Tracking → Booking
4. Guest Transfer → History Tracking → Payment Adjustment

### Performance Tests
1. Large dataset pagination (100+ rooms, 500+ beds)
2. Concurrent booking attempts (double booking prevention)
3. Real-time availability updates

### Edge Cases
1. Network interruption during booking
2. Simultaneous bed booking attempts
3. Invalid date ranges
4. System limits (maximum guests, rooms, etc.)

## Test Environment Setup

### Prerequisites
- Replit development environment
- PostgreSQL database with test data
- Valid authentication credentials
- Sample property and room data

### Test Data Reset Procedures
1. Database cleanup scripts
2. Sample data restoration
3. User session management

## Automation Recommendations

### High Priority for Automation
1. User authentication flows
2. Basic CRUD operations (Create, Read, Update, Delete)
3. Booking creation and validation
4. Availability calculations

### Manual Testing Required
1. User interface responsiveness
2. Complex business logic validation
3. Integration between modules
4. Error message clarity and helpfulness

## Known Issues & Limitations

### Resolved Issues
1. ✅ Room availability count accuracy (fixed with real-time bed calculation)
2. ✅ Bed dropdown filtering (now shows only available beds)
3. ✅ Horizontal form layout (improved for better UX)
4. ✅ Date of birth and profession fields added
5. ✅ Double booking prevention implemented

### Areas for Future Testing
1. Mobile device compatibility
2. Large scale data performance
3. Multi-tenant property management
4. Advanced reporting features
5. Integration with external payment systems

## Test Execution Guidelines

### Pre-Test Setup
1. Verify test environment is clean
2. Ensure sample data is loaded
3. Confirm user authentication works
4. Check database connectivity

### Test Execution Order
1. Authentication and basic navigation
2. Property and room management
3. Lead management and conversion
4. Guest check-in and booking
5. Transfer and billing operations
6. Dashboard and reporting
7. Data integrity validation

### Post-Test Cleanup
1. Reset test data to initial state
2. Clear user sessions
3. Document any issues found
4. Update test cases based on findings