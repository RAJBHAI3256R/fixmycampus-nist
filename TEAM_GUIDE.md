# Group Project Collaboration Guide (GitHub + Local + Cloud)

Simple step-by-step guide so you and your friends can work on **FixMyCampus — NIST College** together without breaking each other's code.

---

## 1. Branches in This Repository

| Branch | What's inside | Best for |
| :--- | :--- | :--- |
| **`main`** | Simple Student ID Login + Photo + Voting UI + optional local Python/SQLite3 backend (`backend/server.py`). Powers the live **GitHub Pages preview link**. | Friends reviewing UI, editing HTML/CSS, and offline SQLite3 viva demos |
| **`firebase-cloud`** | Live **Google Sign-In + Firestore online database** version + Cloud Run `server.js` + audited `firestore.rules`. | Final cloud deployment once the whole group confirms |

---

## 2. Add Your Friend as Collaborator (1-Time Setup)

1. Open [https://github.com/RAJBHAI3256R/fixmycampus-nist](https://github.com/RAJBHAI3256R/fixmycampus-nist).
2. Click **Settings** → **Collaborators** → **Add people**.
3. Enter your friend's **GitHub username** or email and send the invite.
4. Your friend clicks **Accept Invitation** from their email/GitHub notifications.

---

## 3. Easy Daily Workflow (Recommended: GitHub Desktop)

1. Install free **[GitHub Desktop](https://desktop.github.com/)** and sign in with your GitHub account.
2. **File → Clone Repository** → pick `RAJBHAI3256R/fixmycampus-nist`.
3. Every time you work:
   - **Before editing:** Click **Fetch origin → Pull origin** *(gets your friend's latest updates)*.
   - **After editing:** Type a short Summary (e.g., `"Updated header color"`) → click **Commit**.
   - **To share:** Click **Push origin**.
4. Any push to **`main`** automatically updates the mobile preview link in ~1 minute:
   **https://rajbhai3256r.github.io/fixmycampus-nist/**

### Or Using Terminal (Same 3 Steps)

```bash
git clone https://github.com/RAJBHAI3256R/fixmycampus-nist.git   # Only once
git pull                                                          # Get friend's updates
git add . && git commit -m "Describe your change" && git push     # Send your updates
```

---

## 4. How to Run Each Version Locally

- **Simple Offline / SQLite3 version (`main` branch):**
  ```bash
  python3 backend/server.py
  # Open http://localhost:8080
  ```
- **Cloud / Firebase version (`firebase-cloud` branch):**
  ```bash
  git checkout firebase-cloud
  npm install && npm run build && npm start
  # Open http://localhost:8080
  ```

---

## 5. Quick Tip to Avoid Merge Conflicts

Ask each teammate to edit **different files** at the same time (e.g., Friend A edits `index.html`, Friend B edits `css/styles.css`). Always click **Pull** before starting work!
