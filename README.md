# CareNest — Client

<p align="center">
  <strong>Your Health Deserves the Right Care.</strong><br/>
  A modern full-stack healthcare platform for discovering specialists, booking appointments, and managing patient care.
</p>

<p align="center">
  <a href="https://carenest-lifecare.vercel.app">Live Website</a> •
  <a href="https://github.com/mehedilabs/carenest-client">Client Repository</a> •
  <a href="https://github.com/mehedilabs/carenest-server">Server Repository</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.5.3-black?logo=next.js" alt="Next.js"/>
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react" alt="React"/>
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss" alt="Tailwind CSS"/>
  <img src="https://img.shields.io/badge/Better_Auth-Authentication-123C46" alt="Better Auth"/>
</p>

---

## Overview

CareNest is a full-stack telehealth and specialist care booking platform designed to make healthcare services more accessible and manageable.

Patients can discover verified specialists, explore available consultation slots, book appointments, complete payments, and manage their healthcare information. Doctors can manage their schedules and consultations, while administrators oversee platform operations.

The application provides three role-based experiences:

- **Patient** — Find specialists, book appointments, manage payments, and access clinical records.
- **Doctor (Operator)** — Manage availability, appointments, prescriptions, and professional information.
- **Admin** — Manage users, verify doctors, monitor appointments and transactions, and moderate platform content.

The frontend is built with Next.js and TypeScript and communicates with a dedicated Express REST API.

## Live Application

**Website:** [https://carenest-lifecare.vercel.app](https://carenest-lifecare.vercel.app)

**Backend API:** [https://carenest-server-mehedilabs.vercel.app](https://carenest-server-mehedilabs.vercel.app)

## Demo Accounts

Use the following dedicated demo accounts to explore the platform.

| Role    | Email                   | Password    |
| ------- | ----------------------- | ----------- |
| Patient | `demopatient@gmail.com` | `Patient12` |
| Doctor  | `demodoctor@gmail.com`  | `Doctor12`  |
| Admin   | `demoadmin@gmail.com`   | `Admin12`   |

The login page includes Quick Demo Login buttons that automatically fill the corresponding credentials. Users must still click the Login button to authenticate.

**Demo Admin is read-only.** It can explore administrative information and dashboard sections, but cannot perform modifications. The restriction is enforced by the backend as well as the frontend.

> These credentials are intended only for the dedicated public demo accounts.

## CareNest Platform Preview

![CareNest Platform Preview](./screenshots/carenest-homepage.png)

## Key Features

### Public Website

- Responsive healthcare-focused homepage.
- Featured specialists and specialist discovery.
- Department browsing and clinic information.
- Patient testimonials and website reviews.
- Contact page with an interactive map.
- Public doctor profiles and consultation availability.

### Specialist Discovery

- Search specialists by name and specialty.
- Filter by department and city.
- Filter by minimum and maximum consultation fee.
- Sort by newest, consultation fee, and rating.
- Paginated specialist listings.
- View verified specialist profiles and available/booked slots.

### Patient Dashboard

- Manage personal profile information.
- Book and cancel appointments.
- View appointment and payment history.
- Access prescriptions and consultation notes.
- Submit and manage support tickets.
- Access patient-specific clinical information.

### Doctor Dashboard

- Manage consultation availability and slots.
- View and manage appointment schedules.
- Handle appointment attendance and status.
- Create prescriptions and consultation notes.
- View professional analytics and payment history.
- Manage professional profile information.

### Admin Dashboard

- Monitor platform activity through dashboard analytics.
- Manage users and account status.
- Review and verify doctor applications.
- Monitor appointments and transactions.
- Manage support tickets.
- Moderate website reviews.
- Access administrative profile management.

### Appointment Booking and Payments

CareNest uses a temporary appointment reservation workflow:

1. A patient selects a doctor and an available consultation slot.
2. The selected slot is temporarily reserved.
3. A five-minute payment hold gives the patient time to complete checkout.
4. The patient proceeds to Stripe Checkout.
5. Payment confirmation is processed through the backend payment workflow.
6. The appointment status is updated based on payment confirmation.

The interface also provides payment success and cancellation pages.

### AI Health Assistant

The AI Health Assistant provides preliminary health guidance and helps patients discover relevant departments and verified specialists.

Features include:

- Preliminary health guidance.
- Emergency-related detection.
- Department recommendations.
- Verified specialist matching.

The assistant is intended to support healthcare discovery, not replace professional medical diagnosis or emergency medical services.

### Clinical Records and File Management

- Medical reports can be associated with appointments.
- Prescriptions and consultation notes are available through the patient and doctor workflows.
- Private clinical files are stored through Supabase Storage.
- Public profile avatar uploads use ImgBB.

### Authentication and Security

- Email and password authentication.
- Google OAuth sign-in.
- Better Auth with MongoDB adapter.
- Role-aware dashboard access.
- Server-side session handling.
- Protected administrative actions.
- Read-only Demo Admin experience.

## Technology Stack

| Category              | Technologies                     |
| --------------------- | -------------------------------- |
| Framework             | Next.js 16                       |
| UI Library            | React 19                         |
| Language              | TypeScript                       |
| Styling               | Tailwind CSS 4                   |
| Authentication        | Better Auth                      |
| Database Integration  | MongoDB                          |
| Animation             | Framer Motion                    |
| Maps                  | Leaflet, React Leaflet           |
| Icons                 | Lucide React                     |
| Notifications         | Sonner                           |
| UI Components         | Base UI, shadcn-style components |
| Payments              | Stripe                           |
| Avatar Uploads        | ImgBB                            |
| Clinical File Storage | Supabase Storage                 |
| AI Integration        | Google Gemini                    |

## Application Architecture

The client communicates with the backend REST API. Better Auth manages user authentication and sessions, while the Express server verifies JWTs and enforces authorization.

```mermaid
flowchart TD
    A[Patient / Doctor / Admin] --> B[CareNest Next.js Client]
    B --> C[Better Auth]
    B --> D[Express REST API]
    D --> E[MongoDB]
    D --> F[Stripe]
    D --> G[Supabase Storage]
    D --> H[Google Gemini]
    B --> I[ImgBB Avatar Upload]
```

## Local Installation

### Prerequisites

- Node.js and npm
- Git
- A running CareNest backend
- MongoDB connection
- Required authentication and third-party service configurations

### 1. Clone the repository

```bash
git clone https://github.com/mehedilabs/carenest-client.git
cd carenest-client
```

### 2. Install dependencies

```bash
npm install
```

For reproducible installation using the lockfile:

```bash
npm ci
```

### 3. Configure environment variables

Create a `.env.local` file in the project root.

```env
NEXT_PUBLIC_API_URL=http://localhost:5000

BETTER_AUTH_SECRET=your_better_auth_secret
BETTER_AUTH_URL=http://localhost:3000

MONGODB_URI=your_mongodb_connection_string
MONGODB_DB_NAME=carenest

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

IMGBB_API_KEY=your_imgbb_api_key
```

Use the appropriate production URLs and credentials when deploying. Never commit real secrets or `.env` files.

### 4. Start the development server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

Make sure the backend API is running and `NEXT_PUBLIC_API_URL` points to the correct server.

## Available Scripts

| Command         | Description                  |
| --------------- | ---------------------------- |
| `npm run dev`   | Start the development server |
| `npm run build` | Create a production build    |
| `npm run start` | Start the production server  |
| `npm run lint`  | Run ESLint                   |

## Related Repository

The backend API is maintained separately:

[CareNest Server Repository](https://github.com/mehedilabs/carenest-server)

## Author

**Md Mehedi Hasan**

- GitHub: [@mehedilabs](https://github.com/mehedilabs)
- Portfolio: [mehedi-portfolio-bd.vercel.app](https://mehedi-portfolio-bd.vercel.app)

---

\<p align="center"> Built with care to make healthcare access simpler. \</p>
