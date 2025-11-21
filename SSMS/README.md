## Suraksha – Smart Society Security Management System

Suraksha is a focused Visitor and Security Management solution for housing societies. It provides resident approvals, guard operations, and admin oversight with a simplified dashboard and a MERN backend.

## Features

- **Simplified Dashboard**: Four key metrics — Total Visitors Today, Visitors Inside Now, Approvals Pending, Exits Pending.
- **Role-Based Access Control**: Admin, Resident, Guard with scoped features.
- (Removed) Passes/Keys/Zones/Readers/Guard–Reader Mapping.

## Quick Start

Server (Express + MongoDB):

1. cd server
2. cp .env.example .env
3. npm install
4. npm start

Client (CRA React):

1. cd "Suraksha - Smart Society Security Management System/Suraksha - Smart Society Security Management System"
2. npm install
3. npm start

Default Admin: admin / admin123

## Backend

- Auth: JWT (7d)
- Rate limit: /api/auth/* (30 req / 5 min per IP)
- Uploads: Multer (PNG/JPEG only, 2MB)
- CORS: localhost (3000/5173)

### Endpoints (selected)

- POST /api/auth/register | login | validate
- GET  /api/admin/metrics
- GET  /api/admin/reports?page=1&limit=10&fromDate=&toDate=&status=
- GET  /api/visitors?page=1&limit=10&status=&flatNo=&q=
- POST /api/visitors (multipart: { name, phone, flatNo, purpose, photo })
- POST /api/visitors/:id/approve | /deny | /exit
- POST /api/guards/checkin | /exit
- POST /api/residents/pin | /verify-pin

Pagination envelope: { results, count, page, pages }

## Frontend

- Axios client with JWT + 401 auto-logout toast (react-toastify)
- Role-based dashboards:
  - Admin: KPIs + Reports
  - Resident: Approvals + PIN management
  - Guard: Add Visitor (with photo), Check-in, Exit
- Forms validated via react-hook-form + yup

## Tests

- Postman collection: server/tests/Suraksha.postman_collection.json

## Screenshots

Placeholders: add your screenshots here.
