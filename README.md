# FixMyCampus — NIST College (Student Photo Reporting & Voting Board)

A simple, clean, full-stack campus issue reporting web app built around the real student workflow:

1. **Log in with your Student ID** (e.g., `22ECE045` — any new ID auto-registers for demo).
2. **Capture or upload a photo** of what is broken (e.g., classroom projector light, tube light, leaking water cooler, broken bench) + **enter the exact Building & Room number**. *(No price/budget fields — Sir handles repair decisions!)*
3. **All students vote `▲ Repair Karo`** (strictly **1 vote per Student ID** enforced by SQLite `PRIMARY KEY`).
4. **Faculty / Sir logs in** (`FACULTY01` / `nist123`), sees issues automatically sorted by **highest student votes first**, and marks them **In Progress**, **Fixed ✓**, or **Rejected** with an official note for students!

## Run Locally (Full-Stack with SQLite3)

```bash
python3 backend/server.py
```

Open **`http://localhost:8080`**. Zero `pip install` or `npm install` needed!

- **Demo Student:** `22ECE045` (1-click button on login screen)
- **Demo Faculty / Sir:** `FACULTY01` / password `nist123` (1-click button on login screen)

## Project Structure

```text
fixmycampus-nist/
├── index.html              # Login screen, photo feed, camera capture modal, Sir decision modal
├── manifest.json           # PWA manifest for mobile phones
├── css/styles.css          # Clean light/dark responsive photo-card design system
├── js/app.js               # Login, webcam/gallery upload + JPEG compression, voting, Sir panel
├── assets/
│   ├── nist-crest.svg      # NIST FixMyCampus crest logo & favicon
│   └── samples/            # 4 realistic campus issue photos (projector, light, cooler, bench)
├── backend/
│   ├── server.py           # Zero-dependency Python REST API + SQLite3 database
│   └── schema.sql          # Relational schema: users, issues, unique-per-student votes
└── docs/PROJECT_REPORT.md  # Abstract, Mermaid diagrams, API table, test cases & Viva Q&A
```

> Also works offline without Python by opening `index.html` directly (falls back automatically to browser `localStorage`).
