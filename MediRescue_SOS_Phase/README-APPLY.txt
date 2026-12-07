MediRescue AI — SOS Emergency Workflow Patch

Apply this patch to the matching paths in your existing project, preserving your other files. Do not replace .env, node_modules, .git, or package files.

Included:
- Patient SOS form: confirmation, browser GPS, accuracy, optional notes, request history.
- MongoDB EmergencyRequest model and authenticated API.
- Admin Emergency Control Center with 10-second polling, status actions, and OpenStreetMap location link.
- Case-sensitive backend controller import fixes for Linux deployment.

Apply:
1. Make a backup or commit your current project first.
2. Extract the mediRescue folder contents into your existing project root, allowing these exact files to be replaced.
3. Ensure backend/.env has the existing valid MONGODB_URI, JWT_SECRET (at least 32 chars), CLIENT_URL, and COOKIE_NAME values. Do not share secrets.
4. Start backend: cd backend && npm run dev
5. Start frontend in another terminal: cd frontend && npm run dev
6. Log in as a patient, press SEND SOS, allow location permission, and confirm.
7. Log in as an admin in another browser/profile and open the Admin Dashboard. Requests refresh every 10 seconds.

API:
POST /api/emergencies (patient) — { latitude, longitude, accuracyMeters?, notes? }
GET /api/emergencies/my (patient)
GET /api/emergencies (admin/dispatcher)
PATCH /api/emergencies/:id/status (admin/dispatcher) — { status: acknowledged|resolved|cancelled }

Important limitations:
- This is a development/academic workflow, not a live dispatch integration. No ambulance is automatically assigned, no driver is notified, and no call is placed to 112.
- GPS requires user permission and a secure context (localhost is permitted; deployed sites generally need HTTPS).
- Admin alerts use 10-second polling, not Socket.IO push notifications.
- One active pending/acknowledged request per patient is allowed. Close it before creating another.
- Test with consenting test accounts and simulated emergencies only. In a real emergency in India, call 112.

Validation performed here: Node.js syntax checks passed for the changed backend JavaScript files. Full frontend build, MongoDB integration, and browser end-to-end testing have not been run in your local environment.
