# NGO Verification & Discovery Platform — Implementation Plan

A full-stack, production-ready platform for discovering, verifying, and trusting NGOs. Built with React + Vite (Tailwind CSS), Node.js + Express, and MongoDB.

---

## Overview

The platform solves a real-world problem: donors and volunteers cannot easily verify whether an NGO is legitimate. We address this with:
- **Geospatial discovery** (find NGOs near you)
- **Document-based verification** (admins review uploaded docs)
- **Dynamic trust scoring** (weighted formula across verification, ratings, activity)
- **Fraud flagging** (automatic detection of suspicious NGOs)

---

## Proposed Changes

### Backend — `/backend`

#### [NEW] `backend/package.json`
Express, Mongoose, bcryptjs, jsonwebtoken, multer, cors, dotenv, express-validator, node-geocoder, morgan

#### [NEW] `backend/server.js`
Entry point — Express app setup, middleware, route mounting, MongoDB connection

#### [NEW] `backend/config/db.js`
Mongoose connection logic

#### [NEW] `backend/config/cloudinary.js`
Cloudinary/multer-storage configuration for document uploads

---

#### Models (`backend/models/`)

#### [NEW] `backend/models/NGO.js`
```
{
  name, description, category, address,
  location: { type: "Point", coordinates: [lng, lat] },
  documents: [{ name, url, uploadedAt }],
  isVerified: Boolean,
  isFlagged: Boolean,
  trustScore: Number (0–100),
  ratings: [{ userId, rating, comment, createdAt }],
  contactEmail, phone, website,
  profileCompleteness: Number,
  lastActivity: Date,
  createdAt
}
```

#### [NEW] `backend/models/User.js`
```
{ name, email, password (hashed), role: enum[user, admin], createdAt }
```

---

#### Routes + Controllers (`backend/routes/`, `backend/controllers/`)

| Route | Method | Auth | Description |
|-------|--------|------|-------------|
| `/auth/register` | POST | — | Register user |
| `/auth/login` | POST | — | Login, return JWT |
| `/ngos` | GET | — | List all NGOs (filter by category) |
| `/ngos/nearby` | GET | — | Geospatial nearby search |
| `/ngos/:id` | GET | — | NGO detail |
| `/ngos` | POST | Admin | Create NGO |
| `/ngos/:id` | PUT | Admin | Update NGO |
| `/ngos/:id` | DELETE | Admin | Delete NGO |
| `/ngos/:id/verify` | PATCH | Admin | Approve/reject verification |
| `/ngos/:id/documents` | POST | Admin | Upload document |
| `/reviews` | POST | User | Submit rating/review |
| `/admin/ngos` | GET | Admin | Admin: all NGOs incl. flagged |

#### [NEW] `backend/middleware/auth.js`
JWT verification + role guard middleware

#### [NEW] `backend/middleware/upload.js`
Multer config for file uploads (local disk or Cloudinary)

#### [NEW] `backend/utils/trustScore.js`
Trust score calculation:
```
score = (isVerified ? 50 : 0)
      + (avgRating / 5 * 30)
      + (profileCompleteness * 0.10)
      + (recentActivity ? 10 : 0)
```

#### [NEW] `backend/utils/fraudDetection.js`
Auto-flag logic:
- Avg rating < 2.0 AND rating count > 3
- No documents uploaded
- No activity in 6+ months

#### [NEW] `backend/utils/geocode.js`
Geocode address → `{ lat, lng }` using `node-geocoder` (OpenStreetMap/Nominatim — free, no API key)

#### [NEW] `backend/scripts/seed.js`
Seed script: imports NGO data, geocodes addresses, inserts into MongoDB

---

### Frontend — `/frontend`

Built with Vite + React + Tailwind CSS. Uses React Router v6, Axios, Leaflet (OpenStreetMap — no API key needed), React Query.

#### Pages

| Page | Route | Description |
|------|-------|-------------|
| Home | `/` | Hero + search bar + featured NGOs |
| NGO Listings | `/ngos` | Filterable NGO card grid |
| NGO Detail | `/ngos/:id` | Full NGO info + map + reviews |
| Map View | `/map` | Full-screen Leaflet map with all NGOs |
| Login | `/login` | Auth form |
| Register | `/register` | Auth form |
| Admin Dashboard | `/admin` | Admin panel — manage NGOs, verifications |

#### Key Components

- `NGOCard` — Name, category badge, trust score ring, verified badge, flag indicator
- `TrustScoreBadge` — Animated circular progress ring
- `MapView` — Leaflet map with clustered markers
- `ReviewForm` — Star rating + comment submission
- `DocumentList` — Show uploaded docs with download links
- `AdminNGOTable` — Data table with approve/reject/delete actions
- `FilterBar` — Category + radius + verified-only filters
- `NearbySearch` — "Use my location" geospatial search

#### Design System

- **Color palette**: Deep teal primary (`#0D9488`), amber accent (`#F59E0B`), dark bg (`#0F172A`)
- **Typography**: Inter (Google Fonts)
- **Components**: Glassmorphism cards, animated trust score rings, gradient hero
- **Maps**: Leaflet with custom SVG markers, cluster plugin

---

## Open Questions

> [!IMPORTANT]
> **Map API**: Plan uses **Leaflet + OpenStreetMap** (free, no API key). Should I use Google Maps instead? If yes, please provide a Google Maps API key.

> [!IMPORTANT]
> **Document Storage**: Files will be stored on **local disk** (`/uploads`) for local dev. For production, Cloudinary integration is scaffolded. Do you have a Cloudinary account, or should I keep it local-only?

> [!IMPORTANT]
> **NGO Dataset**: You mentioned an Excel file with NGO data. Please share it so I can write a tailored seed/import script. If not available, I'll generate ~20 realistic demo NGOs across India.

> [!NOTE]
> **Geocoding**: Will use OpenStreetMap Nominatim (free). Rate-limited to 1 req/sec, fine for seeding. No Google Maps billing needed.

---

## Project Folder Structure

```
c:\atharv_ngo\
├── backend\
│   ├── config\
│   ├── controllers\
│   ├── middleware\
│   ├── models\
│   ├── routes\
│   ├── scripts\
│   ├── utils\
│   ├── uploads\          ← local document storage
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── frontend\
│   ├── src\
│   │   ├── components\
│   │   ├── pages\
│   │   ├── context\      ← AuthContext, NGOContext
│   │   ├── hooks\
│   │   ├── services\     ← Axios API calls
│   │   └── utils\
│   ├── index.html
│   ├── tailwind.config.js
│   └── package.json
└── README.md
```

---

## Verification Plan

### Backend Tests
- Run `node backend/scripts/seed.js` — verify 20 NGOs seeded
- `GET /api/ngos` — returns array
- `GET /api/ngos/nearby?lat=19.07&lng=72.87&radius=10` — returns nearby NGOs
- `POST /api/auth/register` + `POST /api/auth/login` — JWT returned
- `PATCH /api/ngos/:id/verify` with admin JWT — isVerified flips, trustScore recalculates

### Frontend Verification
- Browser subagent screenshots of Home, Listings, Map, Admin pages
- Verify responsive layout on mobile viewport

### Manual Steps
1. `cd backend && npm install && npm run dev`
2. `cd frontend && npm install && npm run dev`
3. Visit `http://localhost:5173`
