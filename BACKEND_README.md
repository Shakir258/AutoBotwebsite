# AutoBot — Standalone Next.js & PostgreSQL Backend

This document details the architecture, database schema, API reference, and integration guide for the **100% independent Next.js backend**.

---

## 1. Architectural Highlights

- **100% Independent**: Completely eliminates any dependency on the legacy Java / Spring Boot backend (`AutoBot`).
- **Zero Browser Automation / Playwright in Website**: Scrapers and Playwright automations run strictly on your local machine or external worker. The website backend only handles persistence, status updates, recruiter outreach logging, analytics, and UI workflows.
- **Direct PostgreSQL Connection**: Native connection pooling using `pg` with singleton management to prevent connection leaks across Next.js fast refresh cycles.
- **End-to-End Type Safety & Validation**: All inputs and payloads validated via `zod` schemas.

---

## 2. Environment Configuration

In `website/.env.local`:

```env
DATABASE_URL=postgresql://postgres:12345678@localhost:5432/autobot
API_KEY=autobot_secret_sync_key_123
PORT=3000
```

---

## 3. Database Schema Overview

The backend directly connects to the PostgreSQL database with the following tables:

| Table | Description |
|---|---|
| `jobs` | Stores scraped job postings, salary, experience, match score, and application status |
| `companies` | Companies associated with jobs and recruiter contacts |
| `contacts` | Recruiter contacts with verification, email sent, and WhatsApp sent tracking |
| `job_applications` | Audit trail of job applications, resume versions, timestamps, and notes |
| `messages` | Scheduled and sent outreach messages (WhatsApp / Email audit logs) |
| `search_profiles` | Search criteria, target titles, skills, and locations used by your local scrapers |
| `users` | Administrator and user authentication credentials |

---

## 4. How to Start the Application

### 1. Verify PostgreSQL is Running
Ensure PostgreSQL is active on port `5432`:
```powershell
netstat -ano | findstr 5432
```

### 2. Start the Website Application
```powershell
cd website
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 5. API Reference

### Health & Connectivity
- **`GET /api/health`**
  - Verifies PostgreSQL connectivity.
  - Response:
    ```json
    {
      "status": "ok",
      "database": "connected",
      "backend": "Next.js Native Independent Backend",
      "timestamp": "2026-10-25T18:25:55.633Z"
    }
    ```

### Dashboard & Analytics
- **`GET /api/dashboard/stats`**
  - Returns aggregated counts directly from PostgreSQL in a single query.
  - Response:
    ```json
    {
      "totalJobsDiscovered": 21,
      "totalRelevantJobs": 1,
      "totalApplicationsSubmitted": 0,
      "totalApplicationsPending": 0,
      "totalApplicationsFailed": 0,
      "totalCompanies": 11,
      "totalContacts": 9,
      "emailsScheduled": 0,
      "emailsSent": 0,
      "whatsAppScheduled": 0,
      "whatsAppSent": 0
    }
    ```

### Jobs Management
- **`GET /api/jobs`**
  - Query parameters:
    - `page` (default 0)
    - `pageSize` or `size` (default 30)
    - `search` (searches title, company, skills, location)
    - `platform` (`LINKEDIN`, `NAUKRI`, `ALL`)
    - `status` (`DISCOVERED`, `READY_TO_APPLY`, `APPLIED`, etc.)
    - `relevance` (`RELEVANT_ONLY`, `SCORE_70`, `SCORE_50`)
    - `sortBy` (`newest`, `score`, `title`)
  - Response headers include `X-Total-Count`, `X-Page`, `X-Page-Size`.

- **`GET /api/jobs/:id`**
  - Returns single job details with joined company information.

- **`PATCH /api/jobs/:id/status`**
  - Body: `{"status": "APPLIED" | "READY_TO_APPLY" | "SKIPPED" | ...}`
  - Automatically updates job status and creates an application record if status is `APPLIED`.

- **`POST /api/jobs/:id/apply`**
  - Marks job as applied and records resume version and notes in `job_applications`.

- **`POST /api/jobs/:id/analyze`**
  - Evaluates job description against software engineering skill keywords, updates match score, and sets markdown analysis.

### Applications Tracking
- **`GET /api/applications`**
  - Query parameters: `status`, `page`, `pageSize`.
  - Returns list of applications with full job and company details.

- **`POST /api/applications/:jobId/mark-applied`**
  - Records application in `job_applications` and updates `jobs.status = 'APPLIED'`.

### Recruiter Contacts & Outreach
- **`GET /api/contacts`**
  - Query parameters: `page`, `pageSize`, `filter` (`all`, `pending`, `contacted`, `has_phone`, `has_email`), `search`.
- **`POST /api/contacts`**
  - Creates a new recruiter contact.
- **`POST /api/contacts/:id/status`**
  - Parameters (query or body): `channel=EMAIL|WHATSAPP`, `sent=true|false`.
  - Updates contact's outreach flags, increments contact count, and logs an entry in `messages`.

### Outreach Link Helpers
- **`GET /api/outreach/link`**
  - Parameters: `channel=whatsapp&phone=919876543210&text=...` or `channel=email&email=recruiter@example.com&subject=...&body=...`
  - Returns preformatted click-to-chat WhatsApp URL (`https://wa.me/...`) or standard `mailto:` link.

### External Scraper Sync Endpoint (API-Key Protected)
- **`POST /api/sync/jobs`**
  - Header: `x-api-key: autobot_secret_sync_key_123`
  - Accepts a single job or array of jobs `{ "jobs": [...] }`.
  - Upserts by `(platform, platformJobId)`.
  - Example cURL:
    ```bash
    curl -X POST http://localhost:3000/api/sync/jobs \
      -H "Content-Type: application/json" \
      -H "x-api-key: autobot_secret_sync_key_123" \
      -d '{
        "jobs": [
          {
            "platform": "LINKEDIN",
            "platformJobId": "scraped_job_999",
            "jobUrl": "https://linkedin.com/jobs/view/999",
            "title": "Senior Full Stack Engineer",
            "companyName": "Google",
            "location": "Bengaluru, India",
            "salary": "₹35,00,000 - ₹50,00,000",
            "experienceMin": 3,
            "experienceMax": 7,
            "description": "Building high-performance Next.js and TypeScript applications.",
            "skills": "Next.js, TypeScript, PostgreSQL",
            "isEasyApply": true,
            "isRelevant": true,
            "matchScore": 95
          }
        ]
      }'
    ```
