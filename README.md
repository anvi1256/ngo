# NGO Verification & Discovery Platform

A production-ready full-stack web application for discovering, verifying, and trusting NGOs in India.

## 🚀 Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | Node.js + Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT (role-based: user/ngo/admin) |
| Maps | Leaflet + OpenStreetMap |

## 📁 Project Structure

```
c:\atharv_ngo\
├── backend\
│   ├── config\db.js              # MongoDB connection
│   ├── controllers\v1\           # Business logic
│   ├── middleware\               # auth.js, upload.js
│   ├── models\                   # NGO.js, User.js, Donation.js
│   ├── routes\v1\                # /auth /ngos /admin /donations /reviews
│   ├── scripts\seed.js           # 20 real Indian NGOs seed
│   ├── utils\                    # trustScore.js, fraudDetection.js, pagination.js
│   └── server.js
└── frontend\
    └── src\
        ├── components\           # Navbar, NGOCard, UI components
        ├── context\AuthContext   # Auth state + JWT
        ├── pages\                # Home, NGOListings, NGODetail, Map, Auth, Admin
        └── services\api.js       # Axios service layer
```

## ⚙️ Setup & Running

### Prerequisites
- Node.js 18+
- MongoDB running locally on port 27017

### 1. Backend

```bash
cd backend
npm install
# Seed the database with 20 demo NGOs
npm run seed
# Start backend
npm run dev
```

Backend API: `http://localhost:5000/api/v1`

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## 🔑 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@ngoplatform.in | Admin@1234 |
| User | user@example.com | User@1234 |
| NGO | ngo@example.com | NGO@1234 |

## 📡 API Reference (v1)

### Auth
```
POST   /api/v1/auth/register     Register (user/ngo/admin)
POST   /api/v1/auth/login        Login → JWT
GET    /api/v1/auth/me           Get current user [Private]
PUT    /api/v1/auth/me           Update profile [Private]
```

### NGOs
```
GET    /api/v1/ngos              List all (filter: category, verificationStatus, search, sortBy, page, limit)
GET    /api/v1/ngos/nearby       Geospatial search (lat, lng, radius, category, verificationStatus)
GET    /api/v1/ngos/:id          NGO details
POST   /api/v1/ngos              Create NGO [NGO/Admin]
PUT    /api/v1/ngos/:id          Update NGO [NGO owner/Admin]
DELETE /api/v1/ngos/:id          Delete NGO [Admin]
POST   /api/v1/ngos/:id/documents  Upload docs [NGO owner/Admin]
GET    /api/v1/ngos/:id/dashboard  NGO analytics [NGO owner/Admin]
```

### Admin
```
GET    /api/v1/admin/stats        Platform statistics
GET    /api/v1/admin/ngos         All NGOs with full data
GET    /api/v1/admin/users        All users
PATCH  /api/v1/admin/ngos/:id/verify   Approve/reject verification
PATCH  /api/v1/admin/ngos/:id/flag     Flag/unflag NGO
DELETE /api/v1/admin/ngos/:id          Delete NGO
```

### Reviews & Donations
```
POST   /api/v1/reviews/:ngoId        Add review [User]
DELETE /api/v1/reviews/:ngoId/:id    Delete review [User/Admin]
POST   /api/v1/donations             Make donation [User]
GET    /api/v1/donations/my          My donation history [User]
GET    /api/v1/donations/ngo/:id     NGO donations [NGO/Admin]
```

## 🏗️ Key Features

### Role-Based System
- **User**: Browse NGOs, donate, write reviews
- **NGO**: Self-register, upload documents, view dashboard
- **Admin**: Approve/reject verifications, flag fraud, delete NGOs

### Trust Score Algorithm (0–100)
| Component | Weight |
|-----------|--------|
| Verification status | 40 pts |
| Document quality | 20 pts |
| User ratings | 20 pts |
| Profile completeness | 10 pts |
| Activity | 10 pts |

### Fraud Detection (fraudScore 0–100)
| Indicator | Weight |
|-----------|--------|
| No documents | +35 |
| Low ratings (<2.0 with 3+ reviews) | +25 |
| Rapid negative reviews | +20 |
| Inactive 6+ months | +15 |
| Verification rejected | +10 |

Auto-flags if fraudScore ≥ 50.

### MongoDB Indexes
- `location: '2dsphere'` — geospatial queries
- `{ name, description, tags } text` — full-text search
- `{ category, verificationStatus, location }` — compound
- `{ trustScore: -1 }`, `{ isFlagged }`, `{ slug }` — sorted lookups

## 🎨 Design System
- **Colors**: Deep navy (#0b1326), teal primary (#0D9488), amber accent (#F59E0B)
- **Style**: Glassmorphism cards, gradient CTAs, animated trust score rings
- **Font**: Inter (Google Fonts)
- **Maps**: Leaflet + OpenStreetMap (no API key needed)
