import React from "react";
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try { await login(form); navigate('/dashboard'); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <main className="auth-page"><section className="auth-card">
    <Link className="brand" to="/">MediRescue <span>AI</span></Link>
    <h1>Welcome back</h1><p className="muted">Log in to continue to MediRescue AI.</p>
    <form onSubmit={submit} className="form">
      <label>Email address<input type="email" name="email" value={form.email} onChange={update} required autoComplete="email" /></label>
      <label>Password<input type="password" name="password" value={form.password} onChange={update} required autoComplete="current-password" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
    </form>
    <p className="switch">New to MediRescue? <Link to="/register">Create an account</Link></p>
  </section></main>;
}
