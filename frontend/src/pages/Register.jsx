import React from "react";
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try { await register(form); navigate('/dashboard'); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <AuthLayout title="Create your account" subtitle="Register as a patient to request ambulance assistance.">
    <form onSubmit={submit} className="form">
      <label>Full name<input name="name" value={form.name} onChange={update} required minLength="2" autoComplete="name" /></label>
      <label>Email address<input type="email" name="email" value={form.email} onChange={update} required autoComplete="email" /></label>
      <label>Phone number <span className="muted">(optional)</span><input name="phone" value={form.phone} onChange={update} autoComplete="tel" /></label>
      <label>Password<input type="password" name="password" value={form.password} onChange={update} required minLength="8" autoComplete="new-password" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
    </form>
    <p className="switch">Already registered? <Link to="/login">Log in</Link></p>
  </AuthLayout>;
}

function AuthLayout({ title, subtitle, children }) {
  return <main className="auth-page"><section className="auth-card">
    <Link className="brand" to="/">MediRescue <span>AI</span></Link>
    <h1>{title}</h1><p className="muted">{subtitle}</p>{children}
  </section></main>;
}
