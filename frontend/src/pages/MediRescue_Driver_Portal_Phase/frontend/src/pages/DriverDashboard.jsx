import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./DriverPortal.css";
const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export default function DriverDashboard() {
  const navigate = useNavigate();
  const [driver, setDriver] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true); setError("");
    try {
      const res = await fetch(`${API}/driver/dashboard`, { credentials:"include" });
      const data = await res.json();
      if (res.status === 401) { navigate("/driver/login", { replace:true }); return; }
      if (!res.ok) throw new Error(data.message || "Could not load dashboard.");
      setDriver(data.driver);
    } catch(err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function availability(value) {
    setSaving(true); setError(""); setNotice("");
    try {
      const res = await fetch(`${API}/driver/availability`, { method:"PATCH",
        headers:{ "Content-Type":"application/json" }, credentials:"include",
        body:JSON.stringify({ availability:value }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Could not update availability.");
      setDriver(d => ({ ...d, availability:data.driver?.availability || value }));
      setNotice(data.message || "Availability updated.");
    } catch(err) { setError(err.message); }
    finally { setSaving(false); }
  }
  async function logout() {
    try { await fetch(`${API}/auth/logout`, { method:"POST", credentials:"include" }); }
    finally { navigate("/driver/login", { replace:true }); }
  }

  if (loading) return <main className="dp-page"><section className="dp-card">Loading dashboard...</section></main>;
  return <main className="dp-dashboard"><header className="dp-topbar">
    <Link className="dp-brand" to="/">MediRescue <span>AI</span></Link><button className="dp-secondary" onClick={logout}>Log out</button>
  </header><section className="dp-dashboard-inner">
    <p className="dp-eyebrow">AMBULANCE PARTNER PORTAL</p><h1>Driver dashboard</h1>
    <p className="dp-subtitle">Manage your driver profile and availability.</p>
    {error && <div className="dp-alert">{error}</div>}{notice && <div className="dp-success">{notice}</div>}
    {driver && <>
      <div className="dp-summary">
        <div><span>Driver</span><strong>{driver.name || "Driver"}</strong></div>
        <div><span>Verification</span><strong className={`dp-status ${driver.verificationStatus}`}>{driver.verificationStatus}</strong></div>
        <div><span>Availability</span><strong>{driver.availability}</strong></div>
      </div>
      <section className="dp-panel"><h2>Ambulance details</h2><dl className="dp-details">
        <dt>Email</dt><dd>{driver.email || "—"}</dd><dt>Phone</dt><dd>{driver.phone || "—"}</dd>
        <dt>Ambulance type</dt><dd>{driver.ambulanceType || "—"}</dd>
        <dt>Vehicle registration</dt><dd>{driver.vehicleRegistrationNumber || "—"}</dd>
      </dl></section>
      <section className="dp-panel"><h2>Availability</h2>
        {driver.verificationStatus !== "approved" ?
          <p>Your account is <strong>{driver.verificationStatus}</strong>. You can become available after admin approval.</p> :
          <div className="dp-actions">
            <button className="dp-primary" disabled={saving || driver.availability === "available"} onClick={() => availability("available")}>Go available</button>
            <button className="dp-secondary" disabled={saving || driver.availability === "offline"} onClick={() => availability("offline")}>Go offline</button>
          </div>}
      </section>
    </>}
    <p className="dp-disclaimer">Development build only; this is not a live emergency dispatch service. In an emergency in India, call 112.</p>
  </section></main>;
}
