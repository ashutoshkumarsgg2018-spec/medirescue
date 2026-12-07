import React from "react";
import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";

import DriverLoginPage from "./pages/DriverLoginPage";
import DriverRegisterPage from "./pages/DriverRegisterPage";
import DriverDashboard from "./pages/DriverDashboard";
import DriverEditProfile from "./pages/DriverEditProfile";

import "./styles.css";

function Home() {
  const { user, loading } = useAuth();

  if (loading) {
    return <main className="center-screen">Loading…</main>;
  }

  return (
    <main className="home">
      <header className="home-header">
        <div className="brand">MediRescue <span>AI</span></div>
        <span className="platform-tag">SMART EMERGENCY CARE PLATFORM</span>
      </header>

      <section className="home-hero">
        <p className="eyebrow">SMART AMBULANCE RESPONSE PLATFORM</p>
        <h1>Emergency assistance, connected.</h1>
        <p className="muted">
          Connecting patients, ambulance drivers and emergency healthcare
          services through one intelligent platform.
        </p>
      </section>

      {user ? (
        <section className="portal-card">
          <h2>Welcome back, {user.name}!</h2>
          <Link className="button-link" to="/dashboard">
            Go to dashboard
          </Link>
        </section>
      ) : (
        <section className="portal-section">
          <h2>Choose Your Portal</h2>
          <p className="muted">Select your account type to continue.</p>

          <div className="portal-grid">
            <article className="portal-card">
              <div className="portal-icon">🧑‍⚕️</div>
              <h3>Patient Portal</h3>
              <p>
                Access emergency assistance, ambulance services and
                healthcare information.
              </p>
              <div className="portal-actions">
                <Link className="button-link" to="/login">
                  Patient Log in
                </Link>
                <Link className="button-link outline" to="/register">
                  Create Patient Account
                </Link>
              </div>
            </article>

            <article className="portal-card">
              <div className="portal-icon">🚑</div>
              <h3>Ambulance Driver Portal</h3>
              <p>
                Manage your ambulance profile, verification status and
                availability.
              </p>
              <div className="portal-actions">
                <Link className="button-link" to="/driver/login">
                  Driver Log in
                </Link>
                <Link className="button-link outline" to="/driver/register">
                  Register as Driver
                </Link>
              </div>
            </article>
          </div>
        </section>
      )}

      <p className="disclaimer">
        This development build is not a live emergency dispatch service.
        In a real emergency in India, call 112 or your local emergency service.
      </p>
    </main>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

      {/* Patient routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
      </Route>

      {/* Driver routes */}
      <Route path="/driver/login" element={<DriverLoginPage />} />
      <Route path="/driver/register" element={<DriverRegisterPage />} />
      <Route path="/driver/dashboard" element={<DriverDashboard />} />
      <Route path="/driver/edit-profile" element={<DriverEditProfile />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}