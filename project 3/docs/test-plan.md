# Test Plan

## Scope
Covers authentication, role routing, CRUD operations for surgeries, emergency handling, notifications, and logging.

## Pre-requisites
- Firebase project configured
- Test users: one admin, one user
- Seed data: a few doctors, patients, and operating rooms

## Test Cases
1. Auth
   - Sign up new user -> `users` doc created with role `user`
   - Login user -> routed to `index.html`
   - Login admin -> routed to `admin.html`
   - Logout -> session cleared, back to `login.html`
2. Role Guard
   - Non-admin accessing `admin.html` -> redirected to `index.html`
3. Doctors/Patients/OTs (Admin)
   - Create, edit, delete entities; list updates in UI
4. Surgery Scheduling (Admin)
   - Create surgery with required fields -> appears in schedule list
   - Update date/time/OT -> list reflects change
   - Attach report -> file uploaded to Storage, URL saved
   - Cancel surgery -> status `cancelled`, hidden from active list
   - Postpone surgery -> status `postponed`, new date/time set
   - Mark complete -> status `completed`
5. Emergency Handling
   - Create emergency surgery -> flagged, sorted to top
   - Adjust priority -> list order updates
6. Notifications
   - On create/update/cancel -> notifications created for assigned staff
   - User receives in-app notification banner/list
   - Mark read -> notification hidden from unread list
7. Logging
   - Every operation creates `logs` entry with action, entity, userId
   - Admin can query logs (via Firestore console for MVP)
8. Date Ranges & Filters (User)
   - Change date filters -> list matches the selected window
   - Filter by doctor/OT/emergency -> correct items displayed
9. Failure Handling
   - Missing required fields -> validation error displayed
   - Network error -> user-friendly message and no silent failures

## Non-Functional
- Performance: List renders < 200ms for 50 surgeries
- Security: Users cannot perform admin-only actions
- Portability: Works on Chrome/Edge/Firefox (latest)

