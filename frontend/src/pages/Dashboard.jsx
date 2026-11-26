import { useAuth } from '../context/AuthContext';

const roleLabels = {
  patient: 'Patient', driver: 'Ambulance driver', dispatcher: 'Dispatcher', admin: 'Administrator'
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  return <main className="dashboard">
    <header className="topbar"><div className="brand">MediRescue <span>AI</span></div><button className="secondary" onClick={logout}>Log out</button></header>
    <section className="welcome-card">
      <p className="eyebrow">MODULE 1 · AUTHENTICATION</p>
      <h1>Welcome, {user.name}</h1>
      <p>You are logged in as <strong>{roleLabels[user.role] || user.role}</strong>.</p>
      <p className="muted">Your account session is active. Ambulance booking and role-specific features will be added in later modules.</p>
    </section>
    <section className="profile-card"><h2>Account details</h2>
      <dl><dt>Name</dt><dd>{user.name}</dd><dt>Email</dt><dd>{user.email}</dd><dt>Phone</dt><dd>{user.phone || 'Not provided'}</dd><dt>Role</dt><dd>{roleLabels[user.role] || user.role}</dd></dl>
    </section>
  </main>;
}
