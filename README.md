# FleetOps - Fleet Management System

A production-grade fleet management platform built with PostgreSQL, Express.js, React, and Three.js.

## Features

- **Vehicle Registry** - Complete asset lifecycle management (AVAILABLE, ON_TRIP, IN_SHOP, RETIRED)
- **Driver Management** - License validation, safety scores, compliance tracking
- **Trip Management** - Cargo validation, capacity checks, route tracking
- **Maintenance Logs** - Preventive and reactive maintenance scheduling
- **Expense Tracking** - Fuel, maintenance, toll, and insurance cost analysis
- **Real-time Dashboard** - Live KPIs with WebSocket updates (Socket.io)
- **Analytics & Reporting** - Fuel efficiency, vehicle ROI, cost trends with CSV/PDF export
- **3D Fleet Visualization** - Three.js powered interactive fleet view
- **Role-Based Access Control** - Admin, Fleet Manager, Dispatcher, Safety Officer, Financial Analyst

## Tech Stack

### Backend
- Node.js + Express.js
- PostgreSQL with connection pooling
- JWT authentication (access + refresh tokens)
- Socket.io for real-time updates
- Joi for input validation
- PDFKit + json2csv for exports

### Frontend
- React (JSX) + Vite
- Zustand for state management
- Three.js for 3D visualization
- Framer Motion for animations
- Recharts for data visualization
- Tailwind CSS with glassmorphism design
- Radix UI components

## Architecture

```
MVC + Service Layer Pattern
├── Models     → PostgreSQL queries (parameterized)
├── Services   → Business logic & rule enforcement
├── Controllers → Request/response handling
├── Routes     → API endpoint definitions
└── Middleware  → Auth, RBAC, validation, error handling
```

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+

### Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your database credentials
npm install
npm run migrate
npm run seed
npm run dev
```

### Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@fleetops.com | admin123 |
| Fleet Manager | manager@fleetops.com | password123 |
| Dispatcher | dispatch@fleetops.com | password123 |
| Safety Officer | safety@fleetops.com | password123 |
| Financial Analyst | finance@fleetops.com | password123 |

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password

### Vehicles
- `GET /api/vehicles` - List vehicles (with filters & pagination)
- `GET /api/vehicles/:id` - Get vehicle details
- `POST /api/vehicles` - Create vehicle
- `PUT /api/vehicles/:id` - Update vehicle
- `PATCH /api/vehicles/:id/status` - Update vehicle status
- `DELETE /api/vehicles/:id` - Delete vehicle

### Drivers
- `GET /api/drivers` - List drivers
- `GET /api/drivers/:id` - Get driver details
- `POST /api/drivers` - Create driver
- `PUT /api/drivers/:id` - Update driver
- `PATCH /api/drivers/:id/status` - Update driver status
- `DELETE /api/drivers/:id` - Delete driver

### Trips
- `GET /api/trips` - List trips
- `GET /api/trips/:id` - Get trip details
- `POST /api/trips` - Create trip
- `PATCH /api/trips/:id/dispatch` - Dispatch trip
- `PATCH /api/trips/:id/complete` - Complete trip
- `PATCH /api/trips/:id/cancel` - Cancel trip
- `DELETE /api/trips/:id` - Delete trip

### Maintenance
- `GET /api/maintenance` - List maintenance logs
- `POST /api/maintenance` - Create maintenance log
- `PATCH /api/maintenance/:id/complete` - Complete maintenance
- `DELETE /api/maintenance/:id` - Delete maintenance log

### Expenses
- `GET /api/expenses` - List expenses
- `POST /api/expenses` - Create expense
- `DELETE /api/expenses/:id` - Delete expense

### Analytics
- `GET /api/analytics/dashboard` - Dashboard KPIs
- `GET /api/analytics/fuel-efficiency` - Fuel efficiency metrics
- `GET /api/analytics/vehicle-roi` - Vehicle ROI analysis
- `GET /api/analytics/cost-trends` - Cost trends
- `GET /api/analytics/driver-performance` - Driver performance

### Export
- `GET /api/export/expenses/csv` - Export expenses as CSV
- `GET /api/export/expenses/pdf` - Export expenses as PDF
- `GET /api/export/trips/csv` - Export trips as CSV
- `GET /api/export/maintenance/csv` - Export maintenance as CSV

## Business Rules

1. **Cargo Weight** must not exceed vehicle capacity
2. **Vehicle** must be AVAILABLE to be assigned to a trip
3. **Driver** must be ON_DUTY with a valid (non-expired) license
4. **Vehicle status transitions** are restricted (e.g., RETIRED is terminal)
5. **Maintenance** sets vehicle to IN_SHOP, removing from dispatch pool
6. **Trip completion** updates vehicle odometer and driver trip count

## License

MIT
