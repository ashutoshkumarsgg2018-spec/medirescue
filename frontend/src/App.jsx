import React from "react";
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import './styles.css';

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <main className="center-screen">Loading…</main>;
  return <main className="home"><div className="brand">MediRescue <span>AI</span></div>
    <div className="home-copy"><p className="eyebrow">SMART AMBULANCE RESPONSE PLATFORM</p>
      <h1>Emergency assistance, connected.</h1>
      <p className="muted">A platform concept for ambulance booking, dispatch coordination and real-time tracking.</p>
      <div className="actions">{user ? <Link className="button-link" to="/dashboard">Go to dashboard</Link> : <><Link className="button-link" to="/register">Create account</Link><Link className="button-link outline" to="/login">Log in</Link></>}</div>
    </div>
    <p className="disclaimer">For this development build, registration creates a patient account. This application is not an emergency dispatch service. In a real emergency in India, call 112 or your local emergency service.</p>
  </main>;
}

function AppRoutes() {
  return <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route element={<ProtectedRoute />}><Route path="/dashboard" element={<Dashboard />} /></Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter>;
}
