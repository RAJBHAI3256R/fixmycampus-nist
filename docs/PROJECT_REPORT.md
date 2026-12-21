# FixMyCampus — NIST College
## Major Project Report & Viva Guide

---

## 1. Abstract

**FixMyCampus** is a simple, photo-first web application designed for college students and faculty to report and prioritize everyday campus maintenance issues (such as a broken classroom projector light, flickering LED tube, leaking hostel water cooler, or damaged student desk).

Students log in using their **Student ID**, capture or upload a **photo** with the **building and room location**, and post it to a shared **Campus Board**. All students can then **vote (`▲ Repair Karo`)** on posted issues—with a database-enforced rule of **one vote per Student ID per issue**. Cost estimation and repair decisions are intentionally kept out of the student flow; **Faculty / Sir** review the top-voted issues and update their status (**In Progress**, **Fixed ✓**, or **Rejected**) with an official remark.

---

## 2. Problem Statement & Objective

- **Problem:** When a classroom light or projector stops working, students have no central visual way to show where the issue is, and faculty have no clear view of which problems affect the most students.
- **Objective:**
  1. Keep reporting effortless: **Login → Photo → Room Location → Post** (no complex price/budget forms for students).
  2. Prevent fake or duplicate voting via **unique `(issue_id, student_id)`** enforcement in SQLite3.
  3. Automatically rank the shared feed by **highest student votes** so faculty/management can decide what to repair first.
  4. Provide **English / हिन्दी** toggle and **Light / Dark mode** with mobile camera support (`capture="environment"` + desktop webcam).

---

## 3. System Architecture

```mermaid
flowchart LR
    S["Student (Student ID Login)"] -->|"Photo + Location + Vote"| FE["Web App\n(HTML + CSS + JS)"]
    F["Faculty / Sir (Admin Login)"] -->|"Review + Status + Remark"| FE
    FE -->|"REST JSON API"| API["Python Server\n(backend/server.py)"]
    API --> DB[("SQLite3 DB\nusers · issues · votes")]
    FE -.->|"Offline fallback"| LS["localStorage"]
```

---

## 4. Database ER Diagram (`backend/schema.sql`)

```mermaid
erDiagram
    USERS ||--o{ ISSUES : reports
    USERS ||--o{ VOTES : casts
    ISSUES ||--o{ VOTES : receives
    USERS {
        text id PK "e.g. 22ECE045 / FACULTY01"
        text name
        text dept
        text role "student | faculty"
        text password "SHA-256 hash"
    }
    ISSUES {
        text id PK
        text title
        text note
        text category
        text building
        text room
        text photo "Path or compressed JPEG data URL"
        text reporter_id FK
        text status "Pending | In Progress | Fixed | Rejected"
        text faculty_remark
        text created_at
    }
    VOTES {
        text issue_id PK, FK
        text student_id PK, FK
        text created_at
    }
```

---

## 5. REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Checks server & SQLite3 status |
| `POST` | `/api/login` | Student ID login/auto-register or Faculty password login |
| `GET` | `/api/issues` | Returns all issues sorted by highest vote count |
| `POST` | `/api/issues` | Creates a new issue with photo + location and auto-votes reporter |
| `POST` | `/api/issues/{id}/vote` | Toggles 1 vote per `(issue_id, student_id)` |
| `PATCH` | `/api/issues/{id}/decision` | Faculty/Sir updates `status` and `facultyRemark` |
| `DELETE` | `/api/issues/{id}` | Deletes an issue (cascades its votes) |
| `POST` | `/api/reset` | Resets database to sample campus data |

---

## 6. Key Technical Details for Viva

- **Why a composite primary key `(issue_id, student_id)` on `votes`?**
  It guarantees at the **database level** that one student cannot spam multiple votes on the same issue.
- **How are photos handled efficiently?**
  The frontend compresses uploaded/captured photos using an HTML5 `<canvas>` (max width `960px`, JPEG quality `0.78`) before sending them to the backend, keeping storage and load times fast.
- **Why no cost/price field for students?**
  Per project scope, students only identify the problem, attach photo evidence, specify the room location, and vote on urgency. Budget and vendor decisions stay strictly with faculty/administration.
- **Future Scope:**
  Replace local SHA-256 demo auth with `@nist.edu` SSO / Firebase Auth, store photos in cloud object storage (S3 / Cloud Storage), and send real WhatsApp/Email alerts when Sir marks an issue **Fixed**.
