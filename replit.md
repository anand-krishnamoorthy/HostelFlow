# Overview

HostelHub is a comprehensive hostel management system built as a full-stack web application. The system handles the complete lifecycle of hostel operations including property management, lead tracking, booking management, guest services, payment processing, complaint resolution, automated invoice generation, and electricity charges management. The application features a React-based frontend with a modern UI design system and an Express.js backend with PostgreSQL database integration.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript for type safety and better developer experience
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state management and caching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and CSS variables for theming
- **Forms**: React Hook Form with Zod schema validation for type-safe form handling
- **Build Tool**: Vite for fast development and optimized production builds

## Backend Architecture
- **Framework**: Express.js with TypeScript for the REST API server
- **Database ORM**: Drizzle ORM for type-safe database operations and schema management
- **Authentication**: Replit Auth integration with OpenID Connect for secure user authentication
- **Session Management**: Express sessions with PostgreSQL session storage
- **API Design**: RESTful endpoints with standardized request/response patterns
- **Middleware**: Custom logging, error handling, and authentication middleware

## Database Design
- **Database**: PostgreSQL with connection pooling via Neon serverless
- **Schema Management**: Drizzle Kit for database migrations and schema synchronization
- **Core Entities**: Users, Properties, Rooms, Leads, Bookings, Payments, Complaints, Invoices, Invoice Items, and Electricity Charges
- **Relationships**: Foreign key constraints maintaining data integrity across entities
- **Session Storage**: Dedicated sessions table for authentication state persistence
- **Billing System**: Automated invoice generation with itemized billing including rent and electricity charges

## Authentication & Authorization
- **Provider**: Replit Auth using OpenID Connect protocol
- **Session Strategy**: Server-side sessions with PostgreSQL storage
- **Security**: HTTP-only cookies with secure flags and CSRF protection
- **User Management**: Automatic user creation and profile synchronization
- **Route Protection**: Middleware-based authentication checks for protected endpoints

## Project Structure
- **Monorepo**: Client, server, and shared code in a single repository
- **Shared Types**: Common TypeScript interfaces and Zod schemas in `/shared`
- **Path Aliases**: TypeScript path mapping for clean imports (`@/` for client, `@shared/` for shared)
- **Development**: Hot module replacement in development with production-optimized builds

# External Dependencies

## Database Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Database URL**: Environment variable configuration for database connections

## Authentication Services
- **Replit Auth**: OAuth 2.0/OpenID Connect authentication provider
- **Session Storage**: PostgreSQL-based session management with connect-pg-simple

## UI/UX Libraries
- **Radix UI**: Accessible component primitives for complex UI components
- **Lucide React**: Icon library for consistent iconography
- **Tailwind CSS**: Utility-first CSS framework with custom design system

## Development Tools
- **TypeScript**: Static type checking across frontend and backend
- **ESBuild**: Fast JavaScript bundler for production builds
- **PostCSS**: CSS processing with Tailwind CSS and Autoprefixer plugins

## Runtime Environment
- **Node.js**: Server runtime with ES modules support
- **Replit Platform**: Deployment platform with integrated development environment
- **Environment Variables**: Configuration for database, authentication, and session secrets

## Recent Additions (December 2024)
- **Invoice Generation System**: Automated monthly invoice creation by property with comprehensive billing
- **Electricity Charges Management**: Configurable electricity billing with separate AC charges for enhanced revenue management
- **Advanced Billing Features**: Property-wise invoice organization, status tracking (draft, sent, paid, overdue), and itemized billing
- **Enhanced User Interface**: New navigation sections for invoice and electricity management with intuitive forms and data visualization
- **Database Expansion**: Added invoices, invoice_items, and electricity_charges tables with proper relationships to existing entities

## Test Cases Documentation
- **Comprehensive Test Suite**: Created detailed test cases covering all system modules including authentication, property management, room/bed operations, lead conversion, guest check-in, booking management, transfers, billing, and analytics
- **Test Coverage**: 65+ test cases organized by functional areas with specific objectives, steps, and expected outcomes
- **Regression Testing**: Defined critical paths and edge cases for system validation
- **User Experience Testing**: Included UI/UX validation for form layouts, responsive design, and user workflow optimization

## Recent Improvements (August 2025)
- **Automatic Bed Creation**: Beds are now automatically created when rooms are added, eliminating the need for separate bed initialization
- **Streamlined Workflow**: Removed redundant "Initialize All Beds" functionality and updated bed master interface descriptions
- **Comprehensive Double-Booking Prevention**: Implemented database transaction-based booking with multi-layer validation to prevent race conditions and ensure bed availability integrity
- **Real-Time Validation**: Added bed availability validation endpoints with immediate feedback during booking process
- **Enhanced Lead Management**: Fixed duplicate phone number validation with database constraints, race condition prevention, and proper "No specific property" handling
- **Contact Information Enhancement**: Added alternate contact fields to booking form with comprehensive phone number validation for all contact types
- **Data Integrity Improvements**: Implemented multi-layer duplicate prevention including client-side validation, server-side checks, and database constraints
- **Floor Management**: Added floor field to room management with Ground to 6th Floor options across all room operations (create, edit, bulk create, display)
- **Accurate Analytics**: Fixed dashboard occupancy calculations using actual active bookings instead of unreliable counters, added total rent and vacant rent metrics
- **Property Master Optimization**: Removed static totalRooms and totalBeds fields from properties table, now calculated dynamically from actual bed master data for accuracy
- **Bimonthly EB Charges Support**: Added provision in meter reading screen for bimonthly fixed electricity charges separate from unit-based consumption billing
- **Radio Button Electricity Configuration**: Replaced toggle switches with mutually exclusive radio buttons for electricity billing methods, providing four clear options: meter reading rate, room-specific rate, EB included in rent, and fixed bimonthly charges across all room forms (add, edit, bulk creation)
- **Comprehensive Pagination System**: Implemented pagination across all bed master views (table and card views) with configurable items per page (10-100 for table, 6-48 for cards), smart pagination controls with ellipsis, and automatic filter reset functionality
- **Room Management Pagination**: Added complete pagination system to rooms page with configurable items per page (10-100), smart navigation controls, and automatic page reset on filter changes for efficient handling of large room datasets
- **Guest Bed Transfer System**: Complete guest bed shifting functionality with pro-rated rent calculations based on transfer date, transaction-based data integrity, comprehensive transfer history tracking, and advanced filtering capabilities including property, guest name, and room number search criteria for efficient guest management across multiple properties
- **Enhanced Bed Transfer Interface**: Added destination property selection enabling cross-property transfers, comprehensive filtering system with real-time search, intelligent form validation, and repositioned menu placement below bookings for intuitive workflow navigation
- **Day Rent Functionality**: Comprehensive day-based billing system with separate day rent field in Room Master, day rent booking flag in check-in process, and visual indicators distinguishing between monthly and daily billing modes for flexible hostel accommodation options
- **Manual Invoice Exclusion**: Comprehensive manual invoice creation system allowing users to select specific guests for manual invoice collection, automatically excluding them from automated month-end invoice generation through database tracking with isManualCollection flag, preventing duplicate billing and enabling flexible receipt collection workflows
- **Electricity Billing Fixes**: Fixed electricity charges calculation in invoice preview to properly handle bimonthly charges, meter readings, and different billing types with shared cost calculations among room occupants
- **Redesigned Room Creation Form**: Compact, scrolling-free room creation interface with automatic room number generation based on property selection (similar to bulk room creation), featuring organized horizontal layout for better user experience and efficiency