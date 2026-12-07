# MediRescue AI — Driver Portal Phase

## Included
Copy the four files from `frontend/src/pages/` into the same folder in your project:
- DriverLoginPage.jsx
- DriverRegisterPage.jsx
- DriverDashboard.jsx
- DriverPortal.css

## Add routes in `frontend/src/App.jsx`
Add these imports:
```jsx
import DriverLoginPage from "./pages/DriverLoginPage";
import DriverRegisterPage from "./pages/DriverRegisterPage";
import DriverDashboard from "./pages/DriverDashboard";
```
Inside your existing `<Routes>`:
```jsx
<Route path="/driver/login" element={<DriverLoginPage />} />
<Route path="/driver/register" element={<DriverRegisterPage />} />
<Route path="/driver/dashboard" element={<DriverDashboard />} />
```
Keep all existing routes. If your app uses a ProtectedRoute component, apply it to `/driver/dashboard` using your existing pattern.

## API endpoints used
- POST `/api/auth/login`
- POST `/api/auth/register-driver`
- POST `/api/auth/logout`
- GET `/api/driver/dashboard`
- PATCH `/api/driver/availability`

Requests include `credentials: "include"` for the HTTP-only auth cookie. The frontend uses `VITE_API_BASE_URL`, defaulting to `http://localhost:5000/api`.

Your frontend `.env` should contain:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```
Restart Vite after editing `.env`.

## Expected response shape
Login must return `data.user.role`.
Driver dashboard must return `data.driver` with `name`, `email`, `phone`, `verificationStatus`, `availability`, `ambulanceType`, and `vehicleRegistrationNumber`.
Availability PATCH may return `data.driver.availability`; otherwise the UI uses the requested value after a successful response.

## Important integration notes
- Do not replace `LoginPage.jsx`, `Dashboard.jsx`, `AuthContext`, or `App.jsx`; add these pages and route entries only.
- Confirm the backend's logout route is `POST /api/auth/logout`.
- Confirm `driverController.js` exports `updateAvailability`.
- This is a development build, not a live emergency dispatch service. In an emergency in India, call 112.

## Test sequence
1. Start backend (`cd backend`, `npm run dev`).
2. Start frontend (`cd frontend`, `npm run dev`).
3. Visit `/driver/register` and register a test driver with unique details.
4. Confirm MongoDB shows `verificationStatus: pending`.
5. Visit `/driver/login` and sign in.
6. Confirm the dashboard shows pending status.
7. After admin approval, refresh and test Go available / Go offline.
