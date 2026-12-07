import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./DriverPortal.css";
const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export default function DriverLoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        credentials: "include", body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Login failed.");
      if (data.user?.role !== "driver") throw new Error("This page is for ambulance drivers. Use the correct login page.");
      navigate("/driver/dashboard", { replace: true });
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return <main className="dp-page"><section className="dp-card">
    <Link className="dp-brand" to="/">MediRescue <span>AI</span></Link>
    <div className="dp-icon">🚑</div><p className="dp-eyebrow">AMBULANCE PARTNER PORTAL</p>
    <h1>Driver log in</h1><p className="dp-subtitle">Sign in to view your verification status and manage your availability.</p>
    {error && <div className="dp-alert">{error}</div>}
    <form onSubmit={submit}>
      <label htmlFor="driver-email">Email address</label>
      <input id="driver-email" type="email" autoComplete="email" required value={form.email}
        onChange={e => setForm({ ...form, email: e.target.value })} />
      <label htmlFor="driver-password">Password</label>
      <div className="dp-password"><input id="driver-password" type={show ? "text" : "password"}
        autoComplete="current-password" required value={form.password}
        onChange={e => setForm({ ...form, password: e.target.value })} />
        <button type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button></div>
      <button className="dp-primary" disabled={loading}>{loading ? "Signing in..." : "Log in as driver"}</button>
    </form>
    <p className="dp-footer">New ambulance partner? <Link to="/driver/register">Register here</Link></p>
    <p className="dp-footer"><Link to="/login">Patient / general login</Link></p>
  </section></main>;
}
