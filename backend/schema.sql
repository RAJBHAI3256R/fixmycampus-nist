-- FixMyCampus — Simple Campus Photo Reporting & Student Voting Schema
-- Compatible with SQLite3 and easily portable to PostgreSQL/MySQL

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    dept TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('student', 'faculty')),
    password TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS issues (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    note TEXT DEFAULT '',
    category TEXT NOT NULL,
    building TEXT NOT NULL,
    room TEXT NOT NULL,
    photo TEXT NOT NULL,
    reporter_id TEXT NOT NULL,
    reporter_name TEXT NOT NULL,
    reporter_dept TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Pending', 'In Progress', 'Fixed', 'Rejected')),
    faculty_remark TEXT DEFAULT '',
    urgent INTEGER DEFAULT 0,
    after_photo TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    FOREIGN KEY (reporter_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS votes (
    issue_id TEXT NOT NULL,
    student_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (issue_id, student_id),
    FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);
CREATE INDEX IF NOT EXISTS idx_issues_building ON issues(building);
CREATE INDEX IF NOT EXISTS idx_votes_issue ON votes(issue_id);
