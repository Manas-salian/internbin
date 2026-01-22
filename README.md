# Internbin

A landfill for trash internships. Community-driven platform to report and verify scam internship offers.

## Features

- **Smart Search** - Search by company name, email, domain, job title, or paste entire email body
- **Confidence Scoring** - Algorithmic scoring based on reports, validations, and scam patterns
- **Community Validation** - Structured validation system (Same offer / Similar / Not matching)
- **Low-Friction Reporting** - Quick report submission with auto-detection of scam signals
- **Google Authentication** - Required for reports/validations to prevent spam
- **Responsive UI** - Works on desktop and mobile

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Runtime**: Bun
- **Database**: Firebase Firestore
- **Auth**: Firebase Authentication (Google OAuth)
- **Storage**: Firebase Cloud Storage
- **UI**: Tailwind CSS + shadcn/ui
- **Forms**: React Hook Form + Zod

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) installed
- Firebase project with Firestore, Authentication, and Storage enabled

### 1. Clone and Install

```bash
git clone <repo-url>
cd internbin
bun install
```

### 2. Configure Firebase

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable **Google Authentication** in Authentication > Sign-in methods
3. Create a **Firestore database** in production mode
4. Enable **Cloud Storage**
5. Get your Firebase config from Project Settings > General > Your apps

### 3. Set Environment Variables

Copy `.env.example` to `.env.local` and fill in your Firebase credentials:

```bash
cp .env.example .env.local
```

```env
# Firebase Configuration (Client-side)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Firebase Admin (Server-side)
# Generate a service account key from Project Settings > Service Accounts
FIREBASE_SERVICE_ACCOUNT_KEY={"type":"service_account",...}
```

### 4. Deploy Firestore Rules and Indexes

```bash
# Install Firebase CLI
bun add -g firebase-tools

# Login and deploy
firebase login
firebase deploy --only firestore:rules,firestore:indexes
```

### 5. Run Development Server

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── cases/          # GET cases list and details
│   │   ├── reports/        # POST new reports
│   │   ├── search/         # GET search results
│   │   ├── validations/    # POST validations
│   │   └── me/             # GET user profile
│   ├── cases/[caseId]/     # Case detail page
│   ├── report/             # Report submission page
│   ├── disclaimer/         # Legal disclaimer
│   ├── dispute/            # Company dispute form
│   └── page.tsx            # Homepage
├── components/
│   ├── ui/                 # shadcn/ui components
│   ├── case-listings.tsx   # Tabbed case list
│   ├── scam-case-card.tsx  # Case card component
│   ├── search-bar.tsx      # Smart search input
│   └── ...
├── contexts/
│   └── auth-context.tsx    # Firebase auth context
└── lib/
    ├── firebase.ts         # Client-side Firebase
    ├── firebase-admin.ts   # Server-side Firebase Admin
    ├── scam-detection.ts   # Scam signal detection utilities
    ├── types.ts            # TypeScript interfaces
    └── api-utils.ts        # API helper functions
```

## API Routes

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| GET | `/api/search?q=...` | No | Search cases |
| GET | `/api/cases?sort=...` | No | List cases |
| GET | `/api/cases/[id]` | No | Case details |
| POST | `/api/reports` | Yes | Submit report |
| POST | `/api/validations` | Yes | Submit validation |
| GET | `/api/me` | Yes | User profile |

## Confidence Score Formula

```
score = (confirmedCount * 0.06) + (reportCount * 0.03) + (paymentDetected ? 0.1 : 0)
```

Capped at 1.0 (100%)

## Scam Signal Detection

The platform auto-detects:
- 💰 **Payment keywords** - "fee", "deposit", "₹", "$", etc.
- ⏰ **Urgency language** - "immediately", "within 24 hours", etc.
- 📧 **Free email domains** - gmail.com, yahoo.com, etc.
- 🔗 **Suspicious domain patterns** - career-company.com, hr-company.net, etc.

## Legal Considerations

- All reports include disclaimer: "Reports are community-submitted and not verified claims"
- No accusatory language used ("Reported Internship Offer from X" not "X is a scam")
- Company dispute process available
- Trust scoring is hidden from users

## Deploy on Vercel

```bash
vercel
```

Vercel supports Bun runtime natively.

## License

MIT
