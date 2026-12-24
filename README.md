# AutoBot — Next.js Job Search & Application Management Website

A modern, responsive Next.js 16 website built to display, track, and manage job listings collected by the existing Java Spring Boot **AutoBot** application.

---

## 1. Architecture Overview

The system architecture follows a clean separation of concerns:

```text
┌────────────────────────────────────────────────────────┐
│                   Java AutoBot                         │
│  (Spring Boot 3, Playwright, Ollama AI, PostgreSQL)    │
│  - Automated job scraping (LinkedIn, Naukri)           │
│  - AI relevance scoring & skill matching               │
│  - Headless browser auto-apply engine                  │
│  - Authoritative PostgreSQL Database (:5432/autobot)   │
└──────────────────────────┬─────────────────────────────┘
                           │ Existing REST APIs (:8080)
                           ▼
┌────────────────────────────────────────────────────────┐
│                   Next.js Website                      │
│  (Next.js 16 App Router, React 19, TypeScript, Tailwind)│
│  - Authoritative dashboard metrics                     │
│  - Search & multi-parameter job filters (Grid/Table)   │
│  - AI relevance breakdown & score inspection           │
│  - Direct "Apply via AutoBot" workflow                 │
│  - WhatsApp click-to-chat recruiter outreach           │
│  - Email composer with prefilled templates             │
│  - Dedicated application pipeline tracker              │
│  - Automation control panel                            │
└────────────────────────────────────────────────────────┘
```

> **Strict Non-Intrusive Integration**: The `AutoBot/` Java backend is treated as strictly read-only and remains completely unmodified. Both applications share the same PostgreSQL database via Spring Boot REST APIs.

---

## 2. Technology Stack

- **Framework**: Next.js 16 (App Router)
- **UI Library**: React 19
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4
- **Icons**: Lucide React
- **API Client**: Custom typed client with Next.js Server-Side Proxy (`/api/proxy/[...path]`) to prevent CORS and manage session cookies

---

## 3. Implemented Pages & Routes

| Route | Page | Key Features |
|---|---|---|
| `/dashboard` | **Dashboard** | Total jobs discovered, relevant matches, ready to apply, applications submitted, failed applications, recruiter contacts, and quick scraper triggers. |
| `/jobs` | **Discovered Jobs** | Filter by title, company, location, platform (LinkedIn/Naukri), application status, match score; sort by date, score, title; grid and table views; pagination. |
| `/jobs/[id]` | **Job Details** | Detailed view, Ollama AI match explanation, required/matching skills chips, links to job posting, "Apply via AutoBot", WhatsApp and Email outreach modals. |
| `/applications` | **Applications Tracker** | Pipeline tracker categorized by status (`READY_TO_APPLY`, `APPLIED`, `REVIEW_REQUIRED`, `APPLICATION_FAILED`, `SKIPPED`), with retry/apply action. |
| `/contacts` | **Recruiter Directory** | Recruiter contacts extracted from postings, filters for pending vs contacted, click-to-chat WhatsApp, mailto email, and status persistence. |
| `/messages` | **Outreach Messages** | Scheduled & sent outreach logs, filter by email/WhatsApp, retry message dispatch, cancel scheduled message. |
| `/search-profiles` | **Search Profiles** | Read-only inspection of target job titles, required skills, locations, and experience ranges configured in AutoBot; manual discovery runner. |
| `/automation` | **Automation Status** | Scraper triggers (`/api/automation/linkedin/start`, `/api/automation/naukri/start`), execution statistics, and session logs. |
| `/login` | **Authentication** | Spring Security session authentication (`POST /login`), default credentials guide, cookie management. |

---

## 4. Getting Started

### Prerequisites

- **Node.js**: v18.18 or higher (v20+ recommended)
- **npm** or **pnpm**
- **Existing Java AutoBot**: Running on `http://localhost:8080` (requires Java 21 and PostgreSQL `autobot` on port 5432)

### Installation

1. Navigate to the `website` directory:
   ```bash
   cd website
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   ```bash
   cp .env.example .env.local
   ```
   Default `.env.local` contents:
   ```env
   API_BASE_URL=http://localhost:8080
   NEXT_PUBLIC_APP_NAME=AutoBot
   NEXT_PUBLIC_API_URL=/api/proxy
   ```

4. Start development server:
   ```bash
   npm run dev
   ```

5. Open your browser at [http://localhost:3000](http://localhost:3000).

### Production Build

To compile a production bundle:
```bash
npm run build
npm run start
```

---

## 5. API Integration & Backend Mapping

The website uses the following endpoints from the existing Java application:

### Reused Endpoints
- `GET /api/jobs?page={page}&size={size}` — Fetches discovered jobs ordered by date.
- `GET /api/jobs/{id}` — Fetches single job with company and AI analysis.
- `POST /api/jobs/{id}/analyze` — Triggers Ollama AI relevance evaluation on the job.
- `POST /api/jobs/{id}/apply` — Initiates Playwright auto-apply browser flow and saves application record.
- `GET /api/contacts?page={page}&size={size}` — Fetches recruiter contacts.
- `GET /api/contacts/{id}` — Fetches single recruiter contact.
- `POST /contacts/{id}/status?channel={EMAIL|WHATSAPP}&sent=true` — Marks outreach sent in database and logs audit entry.
- `POST /api/messages/schedule` — Schedules outreach message.
- `POST /api/messages/{id}/cancel` — Cancels scheduled outreach message.
- `POST /api/messages/{id}/retry` — Retries dispatching outreach message.
- `POST /api/automation/linkedin/start` — Triggers LinkedIn Playwright scrape.
- `POST /api/automation/naukri/start` — Triggers Naukri Playwright scrape.
- `POST /login` — Standard Spring Security form login (`username`, `password`), creates `JSESSIONID`.
- `POST /logout` — Invalidate session and clears cookie.

### Missing Backend Capabilities Documented
The following items are handled client-side or flagged appropriately:
1. **Direct `GET /api/dashboard/stats`**: Backend calculates statistics inside `DashboardService` but only exposes them via Thymeleaf HTML (`GET /dashboard`). The Next.js frontend computes real-time statistics from the authoritative `Job` records returned by `/api/jobs` without inventing fake data.
2. **Direct `GET /api/search-profiles` JSON REST Endpoint**: Search profiles are currently exposed via Thymeleaf `GET /search-profiles`. The website presents the configured profile read-only and triggers discovery runs via `/api/automation/*/start`.
3. **Direct SMTP Sending**: In `EmailMessageSender.java`, direct JavaMailSender is commented out. The website uses reliable `mailto:` URI generation with prefilled templates and updates the contact outreach audit log via `POST /contacts/{id}/status`.
4. **WhatsApp Provider**: Defaults to mock simulation if no Twilio/WhatsApp API key is configured. The website generates official click-to-chat links (`https://wa.me/{phone}?text=...`) for instant 1-click messaging on WhatsApp Web / Mobile.

---

## 6. Mobile Access and Remote Connectivity Guide

To access the website from a mobile phone or remote device when the Java AutoBot runs on a local laptop:

### Option A: Hosted Backend & PostgreSQL (Recommended for 24/7 Remote Access)
1. Deploy the Spring Boot application (`AutoBot`) to a cloud VM (e.g. AWS EC2, DigitalOcean, Hetzner, Render).
2. Host PostgreSQL on a managed cloud database (e.g. Supabase, AWS RDS, Neon) or cloud VM.
3. Configure your laptop AutoBot worker to point to that remote database (`spring.datasource.url`).
4. Deploy the Next.js `website` to Vercel or cloud host.
5. In your production hosting environment, set `API_BASE_URL=https://api.yourdomain.com`.

### Option B: Local Backend with Secure Private Tunnel (Free, No Server Required)
If you prefer keeping everything on your laptop without cloud hosting fees:
1. **Cloudflare Tunnel (Cloudflared)**:
   ```bash
   cloudflared tunnel --url http://localhost:8080
   ```
   Provides a secure HTTPS URL (e.g., `https://autobot-api.yourdomain.com`) routed to your laptop.
2. **Tailscale / WireGuard (Private Mesh VPN)**:
   - Install Tailscale on your laptop and your mobile phone.
   - Access the backend directly using your laptop's Tailscale IP (e.g., `http://100.x.y.z:8080`).
   - PostgreSQL port 5432 remains private and is never exposed to the public internet.
3. **Running the Website on Phone**:
   - Run Next.js on your laptop with network access:
     ```bash
     npm run dev -- -H 0.0.0.0
     ```
   - Open `http://<laptop-local-ip>:3000` on your mobile phone on the same Wi-Fi.

> **Security Precautions**:
> - Never expose PostgreSQL port 5432 directly to the public internet.
> - Always authenticate through Spring Security (`/login`) before modifying application or outreach statuses.
> - Never expose credentials in client-side code bundles.

---

## 7. Verification Checklist

- [x] Separate Next.js 16 website initialized and functional in `website/`.
- [x] `AutoBot/` directory completely untouched (read-only verification).
- [x] Zero Java files or pom.xml modified.
- [x] Responsive layout with Desktop sidebar, Top header, and Mobile drawer navigation.
- [x] Real-time authoritative dashboard metrics computed from PostgreSQL records.
- [x] Search, multi-criteria filtering, and sorting for jobs.
- [x] Job detail page with AI match analysis and skills breakdown.
- [x] Application pipeline tracker with status filters.
- [x] Recruiter contact directory with WhatsApp click-to-chat and Email mailto generation.
- [x] Automation page with LinkedIn and Naukri Playwright scraper execution.
- [x] Spring Security session authentication integration (`/login`).
- [x] Next.js production build (`npm run build`) completed with 0 errors.
