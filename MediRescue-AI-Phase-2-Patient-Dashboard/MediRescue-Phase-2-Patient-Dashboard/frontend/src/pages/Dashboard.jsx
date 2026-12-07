import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

const roleLabels = {
  patient: 'Patient',
  driver: 'Ambulance driver',
  dispatcher: 'Dispatcher',
  admin: 'Administrator'
};

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true
  };

  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    ambulance: <><path d="M3 7h11v10H3z" /><path d="M14 10h4l3 3v4h-7z" /><path d="M7 17a2 2 0 1 0 4 0M16 17a2 2 0 1 0 4 0" /><path d="M7 10h4M9 8v4" /></>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z" /><path d="M9 3v15M15 6v15" /></>,
    hospital: <><path d="M3 21V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v16" /><path d="M9 21v-5h6v5M12 7v5M9.5 9.5h5" /><path d="M7 13h.01M17 13h.01" /></>,
    history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></>
  };

  return <svg {...common}>{paths[name] || paths.grid}</svg>;
}

function Notice({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="mr-toast" role="status">
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss notification">×</button>
    </div>
  );
}

function PatientDashboard({ user, logout }) {
  const [notice, setNotice] = useState('');
  const [activeNav, setActiveNav] = useState('Overview');

  const showPreviewNotice = (feature) => {
    setNotice(`${feature} is part of the upcoming booking module. This preview does not contact or dispatch an ambulance.`);
  };

  const navItems = [
    { label: 'Overview', icon: 'grid' },
    { label: 'Book ambulance', icon: 'ambulance' },
    { label: 'Track ambulance', icon: 'map' },
    { label: 'Nearby hospitals', icon: 'hospital' },
    { label: 'Booking history', icon: 'history' },
    { label: 'My profile', icon: 'user' }
  ];

  return (
    <div className="mr-app-shell">
      <aside className="mr-sidebar">
        <a className="mr-brand" href="/" aria-label="MediRescue AI home">
          <span className="mr-brand-mark">+</span>
          <span>MediRescue <b>AI</b><small>SMART EMERGENCY RESPONSE</small></span>
        </a>

        <div className="mr-sidebar-label">PATIENT MENU</div>
        <nav className="mr-nav" aria-label="Patient navigation">
          {navItems.map((item) => (
            <button
              type="button"
              key={item.label}
              className={`mr-nav-item ${activeNav === item.label ? 'active' : ''}`}
              onClick={() => {
                setActiveNav(item.label);
                if (item.label !== 'Overview') showPreviewNotice(item.label);
              }}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
              {item.label === 'Book ambulance' && <span className="mr-nav-dot" />}
            </button>
          ))}
        </nav>

        <div className="mr-sidebar-help">
          <div className="mr-help-icon"><Icon name="shield" size={19} /></div>
          <strong>Need urgent help?</strong>
          <p>This development preview does not dispatch emergency services.</p>
          <a href="tel:112">Call 112 in India <Icon name="arrow" size={14} /></a>
        </div>

        <button className="mr-logout" type="button" onClick={logout}>Log out</button>
      </aside>

      <main className="mr-main">
        <header className="mr-topbar">
          <div>
            <p className="mr-breadcrumb">Patient portal <span>/</span> Overview</p>
            <h1>Patient dashboard</h1>
          </div>
          <div className="mr-topbar-actions">
            <button className="mr-icon-button" type="button" aria-label="Notifications" onClick={() => showPreviewNotice('Notifications')}>
              <Icon name="bell" size={19} />
              <i />
            </button>
            <div className="mr-user-chip">
              <div className="mr-avatar">{(user?.name || 'P').trim().charAt(0).toUpperCase()}</div>
              <div><strong>{user?.name || 'Patient'}</strong><small>{roleLabels[user?.role] || 'Patient'}</small></div>
            </div>
          </div>
        </header>

        <section className="mr-welcome-row">
          <div>
            <p className="mr-eyebrow">YOUR HEALTHCARE COMPANION</p>
            <h2>Hello, {user?.name?.split(' ')[0] || 'there'} <span>👋</span></h2>
            <p>Manage ambulance requests and find emergency care from one place.</p>
          </div>
          <div className="mr-date-pill"><span className="mr-status-dot" /> Account active</div>
        </section>

        <section className="mr-emergency-banner">
          <div className="mr-emergency-copy">
            <span className="mr-emergency-kicker">EMERGENCY ASSISTANCE</span>
            <h2>Need an ambulance?</h2>
            <p>Start an ambulance request and share your pickup location and emergency details.</p>
            <button type="button" className="mr-primary-button" onClick={() => showPreviewNotice('Ambulance booking')}>
              Start booking <Icon name="arrow" size={17} />
            </button>
          </div>
          <div className="mr-emergency-art" aria-hidden="true">
            <div className="mr-art-circle"><Icon name="ambulance" size={72} /></div>
            <span className="mr-art-cross">+</span>
          </div>
        </section>

        <section className="mr-section-heading">
          <div><h2>Quick actions</h2><p>Common tasks, all in one place.</p></div>
        </section>

        <section className="mr-quick-grid">
          <button type="button" className="mr-action-card" onClick={() => showPreviewNotice('Book an ambulance')}>
            <span className="mr-action-icon teal"><Icon name="ambulance" size={23} /></span>
            <strong>Book an ambulance</strong>
            <small>Request emergency transport</small>
            <span className="mr-card-arrow"><Icon name="arrow" size={17} /></span>
          </button>
          <button type="button" className="mr-action-card" onClick={() => showPreviewNotice('Live tracking')}>
            <span className="mr-action-icon blue"><Icon name="map" size={23} /></span>
            <strong>Track a booking</strong>
            <small>View ambulance trip progress</small>
            <span className="mr-card-arrow"><Icon name="arrow" size={17} /></span>
          </button>
          <button type="button" className="mr-action-card" onClick={() => showPreviewNotice('Hospital discovery')}>
            <span className="mr-action-icon violet"><Icon name="hospital" size={23} /></span>
            <strong>Find hospitals</strong>
            <small>Explore nearby care facilities</small>
            <span className="mr-card-arrow"><Icon name="arrow" size={17} /></span>
          </button>
        </section>

        <section className="mr-lower-grid">
          <div className="mr-panel mr-booking-panel">
            <div className="mr-panel-heading">
              <div><h2>Recent activity</h2><p>Your latest ambulance requests will appear here.</p></div>
              <button type="button" className="mr-text-button" onClick={() => showPreviewNotice('Booking history')}>View history <Icon name="arrow" size={15} /></button>
            </div>
            <div className="mr-empty-state">
              <div className="mr-empty-icon"><Icon name="history" size={25} /></div>
              <strong>No bookings yet</strong>
              <p>When you request an ambulance, your booking status and trip details will be shown here.</p>
              <button type="button" className="mr-outline-button" onClick={() => showPreviewNotice('Ambulance booking')}>Explore booking</button>
            </div>
          </div>

          <div className="mr-panel mr-location-panel">
            <div className="mr-panel-heading"><div><h2>Pickup location</h2><p>Location will be selected during booking.</p></div></div>
            <div className="mr-map-placeholder">
              <div className="mr-map-grid" />
              <div className="mr-map-pin"><Icon name="pin" size={25} /></div>
              <span className="mr-map-label">Location preview</span>
            </div>
            <button type="button" className="mr-location-button" onClick={() => showPreviewNotice('Location selection')}>
              <Icon name="pin" size={17} /> Choose pickup location
            </button>
          </div>
        </section>

        <footer className="mr-footer">
          <span>© {new Date().getFullYear()} MediRescue AI · Academic development build</span>
          <span><Icon name="shield" size={14} /> Your account session is protected</span>
        </footer>
      </main>

      <Notice message={notice} onClose={() => setNotice('')} />
    </div>
  );
}

function OtherRoleDashboard({ user, logout }) {
  return (
    <main className="mr-other-role">
      <header className="mr-other-header">
        <a className="mr-brand" href="/"><span className="mr-brand-mark">+</span><span>MediRescue <b>AI</b></span></a>
        <button type="button" className="mr-outline-button" onClick={logout}>Log out</button>
      </header>
      <section className="mr-other-card">
        <p className="mr-eyebrow">ROLE-BASED PORTAL</p>
        <h1>Welcome, {user?.name || 'User'}</h1>
        <p>You are signed in as <strong>{roleLabels[user?.role] || user?.role}</strong>.</p>
        <p className="mr-muted">The dedicated {roleLabels[user?.role] || 'user'} workspace will be designed in a later UI/UX step. Your existing authentication session is active.</p>
        <div className="mr-account-details">
          <span>Name</span><strong>{user?.name || '—'}</strong>
          <span>Email</span><strong>{user?.email || '—'}</strong>
          <span>Phone</span><strong>{user?.phone || 'Not provided'}</strong>
          <span>Role</span><strong>{roleLabels[user?.role] || user?.role}</strong>
        </div>
      </section>
    </main>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();

  if (user?.role === 'patient' || !user?.role) {
    return <PatientDashboard user={user} logout={logout} />;
  }

  return <OtherRoleDashboard user={user} logout={logout} />;
}
