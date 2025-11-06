# System Architecture

This is a client-first web application powered by Firebase services.

## Components
- Web Client (HTML/CSS/JS)
- Firebase Authentication
- Firebase Firestore (realtime database)
- Firebase Storage (operative reports)
- Optional: Firebase Hosting / any static hosting

## High-Level Diagram

[Client]
  - UI: `login.html`, `index.html` (user), `admin.html` (admin)
  - App logic: `app.js`, `admin.js`, `logger.js`, `firebase.js`
  - In-app notifications via Firestore listeners

[Firebase]
  - Auth: Email/Password
  - Firestore: `users`, `doctors`, `patients`, `operatingRooms`, `surgeries`, `notifications`, `logs`
  - Storage: Operative reports and attachments

## Data Flow
1. User authenticates via Firebase Auth
2. Role is read from `users/{uid}.role`
3. Admin performs CRUD on `surgeries` and related entities
4. Each mutation creates a `logs` document and dispatches `notifications` to impacted staff
5. Clients subscribe to `surgeries` and `notifications` scoped by date/user

## Security & Safety
- Firestore Rules enforce role-based access:
  - Users can read surgeries relevant for their role; admins have broader rights
  - Users can only read their notifications; admins can publish notifications
  - Logs are append-only; reads are restricted to admins by default
- Client input is validated; serverless functions are not required for MVP

## Deployability
- Cloud: Firebase Hosting (global CDN)
- Edge: Any CDN static hosting (Netlify, Vercel)
- Local: Simple static server

## Observability
- Client logs via `logger.js` to Firestore `logs`
- Console logging mirrors Firestore writes for local debugging

## Justification
- Firebase provides auth, realtime DB, and storage without managing servers
- Client-first simplifies portability and cost, suitable for hospitals with limited IT

