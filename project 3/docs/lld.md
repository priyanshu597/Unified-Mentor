# Low-Level Design (LLD)

## File Structure
- `web/`
  - `index.html` (User schedule view)
  - `admin.html` (Admin scheduler)
  - `login.html` (Auth)
  - `styles.css`
  - `app.js` (User-side logic)
  - `admin.js` (Admin-side logic)
  - `login.js` (Auth flows)
  - `firebase.js` (Firebase init)
  - `logger.js` (Log abstraction)
  - `assets/` (icons)
- `docs/`
  - `architecture.md`, `lld.md`, `test-plan.md`

## Key Modules
### firebase.js
- Initialize Firebase app
- Export: `auth`, `db`, `storage`

### logger.js
- `logAction({ action, entityType, entityId, metadata })`
- Adds user context and writes to Firestore `logs`
- Mirrors to `console`

### login.js
- Signup/Login/Logout with email/password
- On signup, create user in `users` with role `user`
- Route based on role (admin -> `admin.html`, else -> `index.html`)

### app.js (User)
- Load doctor list and schedule list (last 3 days, next 14 days)
- Subscribe to `notifications` for current user
- Render cards; allow filtering by date, doctor, OT, emergency

### admin.js (Admin)
- CRUD for doctors/patients/OTs (MVP: add/edit list-based)
- Surgery form: patient, doctor, anesthesiologist, OT, datetime, duration, anesthesia type, personnel, resources, emergency flag, priority
- Actions: schedule, update, postpone, cancel, complete
- Upload operative reports to Storage; attach URLs to surgery
- Dispatch notifications to affected staff
- Write logs for every mutation

## Collections and Indexes
- Composite indexes recommended:
  - `surgeries` on `scheduledAt` ASC, `otId` ASC
  - `surgeries` on `scheduledAt` DESC, `emergency` DESC, `priority` DESC

## Error Handling
- Guard clauses in UI handlers
- Minimal try/catch around Firebase I/O with user-friendly messages

## Security Rules (outline)
- `users`: read own or admin; write self (limited)
- `surgeries`: admin write; read for staff involved; users read schedules (limited set)
- `notifications`: read own; admin write
- `logs`: admin read; write all via client

## Performance
- Query windows by date range
- Use listeners for live updates
- Debounce search/filter inputs

## Testing Strategy
- Manual UI test plan in `docs/test-plan.md`
- Data seeding script-like steps inside README

