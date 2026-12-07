# MediRescue AI — Phase 2 UI/UX: Patient Dashboard

This is a **patch ZIP** for the existing MediRescue authentication project. It does not replace your backend, authentication, database, or project configuration.

## What this phase adds
- Responsive patient dashboard layout
- Patient navigation sidebar
- Emergency assistance banner
- Quick-action cards for booking, tracking, and hospital discovery
- Recent activity empty state
- Pickup-location preview
- Account identity and logout using the existing AuthContext
- Placeholder notices that clearly state these workflows are not connected yet
- A safety notice explaining that this development preview does not dispatch ambulances

## Files included
Copy these files into the matching locations in your existing project:

- `frontend/src/pages/Dashboard.jsx`
- `frontend/src/pages/Dashboard.css`

No new npm packages are required. The dashboard uses your existing `AuthContext` and `react-router-dom` setup. Your current `App.jsx`, `Login.jsx`, `Register.jsx`, backend, and `.env` files are not replaced.

## Installation on Windows / VS Code

1. Stop the frontend dev server with `Ctrl + C` (optional; Vite also supports hot reload).
2. Extract this ZIP.
3. Copy the included `frontend` folder into your existing `mediRescue` project folder.
4. If Windows asks whether to replace `Dashboard.jsx`, choose **Replace**. The new `Dashboard.css` is an additional file.
5. Start the frontend again:

   ```powershell
   cd C:\Users\LENOVO\Desktop\mediRescue\frontend
   npm run dev
   ```

6. Keep the backend running in its own terminal.
7. Log in using your existing patient account and open `/dashboard`.

## Important
This is the **Phase 2 patient dashboard UI**, not the complete ambulance booking implementation. The booking, tracking, hospital, and history actions intentionally show a preview message. They do not create bookings, identify real available ambulances, or contact emergency services. Do not use this academic preview for real emergencies. In India, call 112 or your local emergency service for an actual emergency.

## Verification checklist
- [ ] Patient login still works.
- [ ] Dashboard opens after login.
- [ ] Patient name appears in the welcome area.
- [ ] Sidebar and quick-action cards display.
- [ ] Buttons show the preview notice instead of claiming a dispatch.
- [ ] Log out returns to the unauthenticated state.
- [ ] Layout remains usable at desktop and mobile widths.

If you encounter a blank screen, open browser DevTools (`F12` → Console) and share the exact red error.
