#!/usr/bin/env python3
"""
FixMyCampus — NIST College (Simple Student Photo Reporting + Voting Backend)
Zero external dependencies (Python 3 stdlib + SQLite3).

Run:
    python3 backend/server.py
Then open http://localhost:8080
"""

from __future__ import annotations

import argparse
import hashlib
import json
import mimetypes
import sqlite3
import sys
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = Path(__file__).resolve().parent
DB_PATH = BACKEND_DIR / "fixmycampus.db"
SCHEMA_PATH = BACKEND_DIR / "schema.sql"


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_pw(pw: str) -> str:
    return hashlib.sha256(f"nist_campus::{pw}".encode("utf-8")).hexdigest()


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))
        if conn.execute("SELECT COUNT(*) FROM users").fetchone()[0] > 0:
            return

        now = datetime.now(timezone.utc)
        demo_users = [
            ("22ECE045", "Aarav Sharma", "ECE", "student", hash_pw("1234"), now.isoformat()),
            ("22ME018", "Riya Verma", "ME", "student", hash_pw("1234"), now.isoformat()),
            ("23CE012", "Rohan Patel", "CE", "student", hash_pw("1234"), now.isoformat()),
            ("22CHEM07", "Ananya Das", "CHEM", "student", hash_pw("1234"), now.isoformat()),
            ("22IE031", "Kabir Joshi", "IE", "student", hash_pw("1234"), now.isoformat()),
            ("FACULTY01", "Dr. S. Mohanty (Sir)", "Admin", "faculty", hash_pw("nist123"), now.isoformat()),
        ]
        conn.executemany(
            "INSERT INTO users (id, name, dept, role, password, created_at) VALUES (?,?,?,?,?,?)",
            demo_users,
        )

        # Ensure sample voter IDs exist so FK constraints hold cleanly
        extra_voters = [f"22NIST{i:02d}" for i in range(1, 21)]
        for vid in extra_voters:
            conn.execute(
                "INSERT OR IGNORE INTO users (id, name, dept, role, password, created_at) VALUES (?,?,?,?,?,?)",
                (vid, f"Student {vid[-2:]}", "ECE", "student", hash_pw("1234"), now.isoformat()),
            )

        seed_issues = [
            (
                "ISS-101",
                "Projector lamp warning light blinking — not turning on",
                "Warning amber light is blinking on the ceiling projector. Morning lecture slides couldn't be shown.",
                "Projector", "ECE Block", "Room 204",
                "assets/samples/projector.jpg",
                "22ECE045", "Aarav Sharma", "ECE",
                "Pending", "", (now - timedelta(hours=3)).isoformat(),
            ),
            (
                "ISS-102",
                "One side of LED tube light not working",
                "Front row tube light is half dead and flickering during class hours.",
                "Light / Fan", "ME Block", "Lecture Hall 102",
                "assets/samples/light.jpg",
                "22ME018", "Riya Verma", "ME",
                "In Progress", "Electrician informed — will replace tube today after 4 PM.",
                (now - timedelta(hours=9)).isoformat(),
            ),
            (
                "ISS-103",
                "Drinking water cooler leaking onto corridor floor",
                "Water is pooling under the cooler tray near the hostel corridor, making the floor slippery.",
                "Water / Washroom", "Boys Hostel", "Hostel A · 1F Corridor",
                "assets/samples/cooler.jpg",
                "23CE012", "Rohan Patel", "CE",
                "Pending", "", (now - timedelta(hours=5)).isoformat(),
            ),
            (
                "ISS-104",
                "Broken wooden corner on front student desk",
                "Desktop edge is chipped and sharp, could snag clothes or scratch hands.",
                "Bench / Desk", "CE Block", "Room 305",
                "assets/samples/bench.jpg",
                "22CHEM07", "Ananya Das", "CHEM",
                "Fixed", "Carpenter repaired and sanded the desk edge. Ready for use.",
                (now - timedelta(days=2)).isoformat(),
            ),
        ]
        conn.executemany(
            """INSERT INTO issues (
                id, title, note, category, building, room, photo,
                reporter_id, reporter_name, reporter_dept, status, faculty_remark, created_at
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            seed_issues,
        )

        # Realistic initial student votes (one per unique student_id)
        seed_votes = {
            "ISS-101": ["22ECE045", "22ME018", "23CE012", "22CHEM07", "22IE031"] + extra_voters[:13],
            "ISS-102": ["22ME018", "22ECE045", "23CE012"] + extra_voters[:7],
            "ISS-103": ["23CE012", "22IE031", "22CHEM07"] + extra_voters[:11],
            "ISS-104": ["22CHEM07", "22ECE045"] + extra_voters[:4],
        }
        for iid, voters in seed_votes.items():
            for vid in voters:
                conn.execute(
                    "INSERT OR IGNORE INTO votes (issue_id, student_id, created_at) VALUES (?,?,?)",
                    (iid, vid, now.isoformat()),
                )
        conn.commit()


def fetch_issues(conn: sqlite3.Connection) -> list[dict]:
    rows = conn.execute("SELECT * FROM issues ORDER BY created_at DESC").fetchall()
    vrows = conn.execute("SELECT issue_id, student_id FROM votes").fetchall()
    vmap: dict[str, list[str]] = {}
    for v in vrows:
        vmap.setdefault(v["issue_id"], []).append(v["student_id"])
    result = []
    for r in rows:
        voters = vmap.get(r["id"], [])
        result.append({
            "id": r["id"],
            "title": r["title"],
            "note": r["note"],
            "category": r["category"],
            "building": r["building"],
            "room": r["room"],
            "photo": r["photo"],
            "reporterId": r["reporter_id"],
            "reporterName": r["reporter_name"],
            "reporterDept": r["reporter_dept"],
            "status": r["status"],
            "facultyRemark": r["faculty_remark"],
            "urgent": bool(r["urgent"]) if "urgent" in r.keys() else False,
            "afterPhoto": r["after_photo"] if "after_photo" in r.keys() else "",
            "createdAt": r["created_at"],
            "votes": len(voters),
            "voters": voters,
        })
    result.sort(key=lambda x: (-x["votes"], x["createdAt"]))
    return result


class CampusHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt: str, *args) -> None:
        sys.stdout.write(f"[FixMyCampus] {fmt % args}\n")

    def _cors(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _send_json(self, code: int, payload: object) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self._cors()
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self) -> dict:
        n = int(self.headers.get("Content-Length", "0"))
        if n == 0:
            return {}
        return json.loads(self.rfile.read(n).decode("utf-8"))

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self) -> None:
        path = urlparse(self.path).path

        if path == "/api/health":
            with get_conn() as conn:
                cnt = conn.execute("SELECT COUNT(*) FROM issues").fetchone()[0]
            self._send_json(200, {"status": "ok", "engine": "SQLite3", "issues": cnt})
            return

        if path == "/api/issues":
            with get_conn() as conn:
                self._send_json(200, fetch_issues(conn))
            return

        rel = "index.html" if path in ("", "/") else path.lstrip("/")
        if rel.startswith("backend/"):
            self._send_json(403, {"error": "Forbidden"})
            return
        target = (ROOT_DIR / rel).resolve()
        if not str(target).startswith(str(ROOT_DIR)) or not target.is_file():
            self._send_json(404, {"error": "Not found"})
            return
        mime, _ = mimetypes.guess_type(str(target))
        raw = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        try:
            body = self._read_json()
        except json.JSONDecodeError:
            self._send_json(400, {"error": "Invalid JSON"})
            return

        if path == "/api/login":
            uid = str(body.get("id", "")).strip().upper()
            role = body.get("role", "student")
            pw = str(body.get("password", "")).strip()
            name = str(body.get("name", "")).strip()
            dept = str(body.get("dept", "ECE")).strip()
            if not uid:
                self._send_json(400, {"error": "Please enter your ID."})
                return

            with get_conn() as conn:
                row = conn.execute("SELECT id, name, dept, role, password FROM users WHERE id = ?", (uid,)).fetchone()
                if role == "faculty":
                    if not row or row["role"] != "faculty":
                        self._send_json(401, {"error": "Invalid Faculty ID. Try FACULTY01 / nist123"})
                        return
                    if pw and row["password"] != hash_pw(pw):
                        self._send_json(401, {"error": "Wrong password. Demo password is nist123"})
                        return
                    self._send_json(200, {"id": row["id"], "name": row["name"], "dept": row["dept"], "role": row["role"]})
                    return

                # Student login: auto-register new Student IDs smoothly for college demo
                if row:
                    if row["role"] == "faculty":
                        self._send_json(400, {"error": "Use the Faculty / Sir Login tab for this ID."})
                        return
                    self._send_json(200, {"id": row["id"], "name": row["name"], "dept": row["dept"], "role": "student"})
                    return
                if not name:
                    name = f"Student {uid}"
                conn.execute(
                    "INSERT INTO users (id, name, dept, role, password, created_at) VALUES (?,?,?,?,?,?)",
                    (uid, name, dept, "student", hash_pw(pw or "1234"), utc_now()),
                )
                conn.commit()
                self._send_json(201, {"id": uid, "name": name, "dept": dept, "role": "student"})
            return

        if path == "/api/issues":
            required = ("title", "building", "room", "reporterId")
            if any(not str(body.get(k, "")).strip() for k in required):
                self._send_json(400, {"error": "Title, building, room, and Student ID are required."})
                return
            with get_conn() as conn:
                cnt = conn.execute("SELECT COUNT(*) FROM issues").fetchone()[0]
                iid = body.get("id") or f"ISS-{101 + cnt + 1}"
                # Ensure unique ID even after deletes
                while conn.execute("SELECT 1 FROM issues WHERE id = ?", (iid,)).fetchone():
                    cnt += 1
                    iid = f"ISS-{101 + cnt + 1}"
                uid = str(body["reporterId"]).strip().upper()
                # Make sure user exists
                if not conn.execute("SELECT 1 FROM users WHERE id = ?", (uid,)).fetchone():
                    conn.execute(
                        "INSERT INTO users (id, name, dept, role, password, created_at) VALUES (?,?,?,?,?,?)",
                        (uid, body.get("reporterName", uid), body.get("reporterDept", "ECE"), "student", hash_pw("1234"), utc_now()),
                    )
                now = utc_now()
                conn.execute(
                    """INSERT INTO issues (
                        id, title, note, category, building, room, photo,
                        reporter_id, reporter_name, reporter_dept, status, faculty_remark, urgent, after_photo, created_at
                    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                    (
                        iid,
                        str(body["title"]).strip(),
                        str(body.get("note", "")).strip(),
                        str(body.get("category", "Light / Fan")).strip(),
                        str(body["building"]).strip(),
                        str(body["room"]).strip(),
                        str(body.get("photo") or "assets/samples/light.jpg"),
                        uid,
                        str(body.get("reporterName", uid)).strip(),
                        str(body.get("reporterDept", "ECE")).strip(),
                        "Pending",
                        "",
                        1 if body.get("urgent") else 0,
                        "",
                        now,
                    ),
                )
                # Reporter auto-votes their own issue
                conn.execute(
                    "INSERT OR IGNORE INTO votes (issue_id, student_id, created_at) VALUES (?,?,?)",
                    (iid, uid, now),
                )
                conn.commit()
            self._send_json(201, {"ok": True, "id": iid})
            return

        if path.startswith("/api/issues/") and path.endswith("/vote"):
            iid = path.split("/")[3]
            uid = str(body.get("studentId", "")).strip().upper()
            if not uid:
                self._send_json(400, {"error": "studentId required"})
                return
            with get_conn() as conn:
                if not conn.execute("SELECT 1 FROM users WHERE id = ?", (uid,)).fetchone():
                    conn.execute(
                        "INSERT INTO users (id, name, dept, role, password, created_at) VALUES (?,?,?,?,?,?)",
                        (uid, body.get("name", uid), "ECE", "student", hash_pw("1234"), utc_now()),
                    )
                exists = conn.execute(
                    "SELECT 1 FROM votes WHERE issue_id = ? AND student_id = ?", (iid, uid)
                ).fetchone()
                if exists:
                    conn.execute("DELETE FROM votes WHERE issue_id = ? AND student_id = ?", (iid, uid))
                    voted = False
                else:
                    conn.execute(
                        "INSERT INTO votes (issue_id, student_id, created_at) VALUES (?,?,?)",
                        (iid, uid, utc_now()),
                    )
                    voted = True
                count = conn.execute("SELECT COUNT(*) FROM votes WHERE issue_id = ?", (iid,)).fetchone()[0]
                conn.commit()
            self._send_json(200, {"ok": True, "voted": voted, "votes": count})
            return

        if path == "/api/reset":
            if DB_PATH.exists():
                DB_PATH.unlink()
            init_db()
            self._send_json(200, {"ok": True})
            return

        self._send_json(404, {"error": "Not found"})

    def do_PATCH(self) -> None:
        path = urlparse(self.path).path
        parts = [p for p in path.split("/") if p]
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "issues" and parts[3] == "decision":
            iid = parts[2]
            try:
                body = self._read_json()
            except json.JSONDecodeError:
                self._send_json(400, {"error": "Invalid JSON"})
                return
            status = str(body.get("status", "Pending"))
            remark = str(body.get("facultyRemark", "")).strip()
            after_photo = str(body.get("afterPhoto", ""))
            if status not in ("Pending", "In Progress", "Fixed", "Rejected"):
                self._send_json(400, {"error": "Invalid status"})
                return
            with get_conn() as conn:
                conn.execute(
                    "UPDATE issues SET status = ?, faculty_remark = ?, after_photo = CASE WHEN ? != '' THEN ? ELSE after_photo END WHERE id = ?",
                    (status, remark, after_photo, after_photo, iid),
                )
                conn.commit()
            self._send_json(200, {"ok": True})
            return
        self._send_json(404, {"error": "Not found"})

    def do_DELETE(self) -> None:
        parts = [p for p in urlparse(self.path).path.split("/") if p]
        if len(parts) == 3 and parts[0] == "api" and parts[1] == "issues":
            iid = parts[2]
            with get_conn() as conn:
                conn.execute("DELETE FROM issues WHERE id = ?", (iid,))
                conn.commit()
            self._send_json(200, {"ok": True})
            return
        self._send_json(404, {"error": "Not found"})


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8080)
    args = parser.parse_args()
    init_db()
    server = ThreadingHTTPServer((args.host, args.port), CampusHandler)
    print(f"FixMyCampus Simple Campus Board running on http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
