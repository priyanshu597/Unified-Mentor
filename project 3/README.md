# Hospital Operation Scheduler (Web)

A web-based Operation Scheduler for Hospital Management built with HTML, CSS, and JavaScript, using Firebase for authentication, storage, and logging. Supports dynamic scheduling of surgeries, emergency handling, role-based access (Admin/User), in-app notifications, and detailed logging.

## Features
- Dynamic surgery scheduling (create, update, postpone, cancel)
- Assign doctors, anesthesiologists, OTs, nurses, assistants
- Capture date/time, OT, anesthesia type, instruments, resources
- Track pre-/post-operative events; attach operative reports
- View and edit OT schedules across dates
- Emergency handling with priority and notifications
- Admin panel: manage doctors/patients, analyze OT activity
- User side: register/login, view doctor details and schedules
- Comprehensive action logging to Firebase

## Tech Stack
- Frontend: HTML, CSS, JavaScript
- Backend/Data: Firebase (Auth, Firestore, Storage)
- Optional: Firebase Hosting for deployment

## Quick Start
1. Create a Firebase project at `https://console.firebase.google.com`
2. Enable Authentication (Email/Password), Firestore, and Storage
3. Create a Web App in Firebase and copy the config
4. Configure `web/firebase.js` with your Firebase config
5. Serve locally (any static server):
   - VS Code Live Server, or
   - `python -m http.server 8080` (Python 3), or
   - `npx serve web`
6. Open `web/login.html` to sign up/log in.

## Roles
- Admin: mark user role by setting `users/{uid}.role = 'admin'` in Firestore
- User: default role `user`

## Data Model (Firestore)
- `users/{uid}`: { email, role, displayName, createdAt }
- `doctors/{doctorId}`: { name, specialization, contact }
- `patients/{patientId}`: { name, mrn, dob, contact }
- `operatingRooms/{otId}`: { name, location, isActive }
- `surgeries/{surgeryId}`:
  - patientId, doctorId, anesthesiologistId
  - otId, scheduledAt (Timestamp), durationMin
  - status: scheduled|postponed|cancelled|completed|in_progress
  - anesthesiaType
  - personnel: { nurses:[], assistants:[] }
  - resources: { instruments:[], materials:[] }
  - emergency: boolean, priority: number
  - preOpEvents: [], postOpEvents: []
  - remarks: string
  - reportUrls: [] (Storage files)
  - createdBy, updatedBy, createdAt, updatedAt
- `notifications/{notifId}`: { userId, message, entityType, entityId, createdAt, read }
- `logs/{logId}`: { userId, action, entityType, entityId, metadata, createdAt }

## Logging
All major actions (auth, CRUD, schedule changes, uploads) use `web/logger.js` to write to `logs` in Firestore and `console`.

## Notifications
In-app notifications via Firestore listeners on `notifications` filtered by `userId`.

## Emergency Handling
Emergency surgeries can be added with `emergency = true` and higher priority. UI surfaces these at the top and notifies assigned staff.

## Deployment
- Firebase Hosting (recommended):
  1. `npm install -g firebase-tools`
  2. `firebase login`
  3. `firebase init hosting` (choose `web` as public dir, SPA yes)
  4. `firebase deploy`
- Static hosting or edge CDNs also work. The app is fully client-side.

## Development Notes
- Ensure Firestore Security Rules restrict access by role. Start with test mode for development only.
- See `docs/architecture.md` and `docs/lld.md` for design details.
- See `docs/test-plan.md` for test cases.

## Version Control & GitHub
```bash
git init
git add .
git commit -m "feat: initial hospital operation scheduler"
git branch -M main
git remote add origin https://github.com/<your-username>/hospital-operation-scheduler.git
git push -u origin main
```

## License
MIT

