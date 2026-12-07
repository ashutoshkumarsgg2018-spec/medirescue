import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./DriverPortal.css";
const API = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
const initial = { name:"", email:"", phone:"", password:"", licenseNumber:"",
  vehicleRegistrationNumber:"", ambulanceType:"Basic Life Support" };

export default function DriverRegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  function change(e) { setForm({ ...form, [e.target.name]: e.target.value }); }
  async function submit(e) {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const res = await fetch(`${API}/auth/register-driver`, { method:"POST",
        headers:{ "Content-Type":"application/json" }, credentials:"include", body:JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Registration failed.");
      navigate("/driver/dashboard", { replace:true });
    } catch(err) { setError(err.message); }
    finally { setLoading(false); }
  }
  return <main className="dp-page"><section className="dp-card dp-wide">
    <Link className="dp-brand" to="/">MediRescue <span>AI</span></Link>
    <p className="dp-eyebrow">AMBULANCE PARTNER PORTAL</p><h1>Driver registration</h1>
    <p className="dp-subtitle">Submit your details. Your account remains pending until an administrator verifies it.</p>
    {error && <div className="dp-alert">{error}</div>}
    <form className="dp-form-grid" onSubmit={submit}>
      <div><label>Full name</label><input name="name" value={form.name} onChange={change} required /></div>
      <div><label>Email address</label><input name="email" type="email" value={form.email} onChange={change} required /></div>
      <div><label>Phone number</label><input name="phone" type="tel" value={form.phone} onChange={change} required /></div>
      <div><label>Password</label><input name="password" type="password" minLength="8" value={form.password} onChange={change} required /></div>
      <div><label>Driving licence number</label><input name="licenseNumber" value={form.licenseNumber} onChange={change} required /></div>
      <div><label>Ambulance registration number</label><input name="vehicleRegistrationNumber" value={form.vehicleRegistrationNumber} onChange={change} required /></div>
      <div className="dp-full"><label>Ambulance type</label><select name="ambulanceType" value={form.ambulanceType} onChange={change}>
        <option>Basic Life Support</option><option>Advanced Life Support</option><option>Patient Transport</option>
      </select></div>
      <button className="dp-primary dp-full" disabled={loading}>{loading ? "Submitting..." : "Create driver account"}</button>
    </form>
    <p className="dp-footer">Already registered? <Link to="/driver/login">Driver log in</Link></p>
  </section></main>;
}
