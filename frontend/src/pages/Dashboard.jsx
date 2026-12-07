import AdminDashboard from "./AdminDashboard";
import EmergencySOS from "../components/EmergencySOS";
import NearbyAmbulances from "../components/NearbyAmbulances";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Dashboard.css";

const roleLabels = {
  patient: "Patient",
  driver: "Ambulance Driver",
  dispatcher: "Dispatcher",
  admin: "Administrator",
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      navigate("/login", { replace: true });
    }
  };
  

  const [activeTab, setActiveTab] = useState("Overview");
  const [location, setLocation] = useState("Location not detected");
  const [toast, setToast] = useState("");
  if (user?.role === "admin") {
  return <AdminDashboard />;
}

  const patientName = user?.name || "Patient";
  const initial = patientName.charAt(0).toUpperCase();

  const showMessage = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 3500);
  };

  const detectLocation = () => {
    if (!navigator.geolocation) {
      showMessage("Your browser does not support location detection.");
      return;
    }

    setLocation("Detecting location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        setLocation(
          `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
        );

        showMessage("Location detected successfully.");
      },
      () => {
        setLocation("Location access unavailable");
        showMessage(
          "Location permission denied or unavailable. Check browser permissions."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
      }
    );
  };

  const navigation = [
    "Overview",
    "Emergency Assistance",
    "Book Ambulance",
    "Nearby Hospitals",
    "My Profile",
  ];

  const handleNavigation = (item) => {
    setActiveTab(item);

    const sectionIds = {
      Overview: "overview",
      "Emergency Assistance": "emergency",
      "Book Ambulance": "booking",
      "Nearby Hospitals": "hospitals",
      "My Profile": "profile",
    };

    document
      .getElementById(sectionIds[item])
      ?.scrollIntoView({ behavior: "smooth" });
  };

  // Patient dashboard
  if (user?.role === "patient") {
    return (
      <div className="mr-app-shell">

        {/* SIDEBAR */}

        <aside className="mr-sidebar">

          <Link to="/" className="mr-brand">
            <span className="mr-brand-mark">+</span>

            <span>
              MediRescue <b>AI</b>
              <small>EMERGENCY CARE PLATFORM</small>
            </span>
          </Link>

          <p className="mr-sidebar-label">MAIN MENU</p>

          <nav className="mr-nav">
            {navigation.map((item, index) => (
              <button
                key={item}
                className={`mr-nav-item ${
                  activeTab === item ? "active" : ""
                }`}
                onClick={() => handleNavigation(item)}
              >
                <span>
                  {["⌂", "✚", "🚑", "⌖", "♙"][index]}
                </span>

                {item}
              </button>
            ))}
          </nav>

          <div className="mr-sidebar-help">
            <div className="mr-help-icon">✚</div>

            <strong>Need emergency help?</strong>

            <p>
              In a real emergency, contact India's emergency
              response service.
            </p>

            <a href="tel:112">Call Emergency 112 →</a>
          </div>

         <button className="mr-logout" onClick={handleLogout}>
  ↪ Log out
</button>

        </aside>

        {/* MAIN CONTENT */}

        <main className="mr-main">

          {/* TOPBAR */}

          <header className="mr-topbar">

            <div>
              <p className="mr-breadcrumb">
                Patient Portal <span>/</span> Dashboard
              </p>

              <h1>Patient Dashboard</h1>
            </div>

            <div className="mr-topbar-actions">

  <div className="mr-user-chip">
    <div className="mr-avatar">{initial}</div>

    <div>
      <strong>{patientName}</strong>
      <small>Patient Account</small>
    </div>
  </div>

  <button
    className="mr-logout-topbar"
    onClick={handleLogout}
  >
    ↪ Log out
  </button>

</div>
          </header>

          {/* WELCOME */}

          <section className="mr-welcome-row" id="overview">

            <div>
              <p className="mr-eyebrow">
                PATIENT OVERVIEW
              </p>

              <h2>
                Welcome back, {patientName.split(" ")[0]}!
                <span> 👋</span>
              </h2>

              <p>
                Manage your emergency assistance and healthcare access
                from one place.
              </p>
            </div>

            <div className="mr-date-pill">
              <span className="mr-status-dot"></span>
              Account Active
            </div>

          </section>

          {/* EMERGENCY BANNER */}

          <section className="mr-emergency-banner" id="emergency">

            <div className="mr-emergency-copy">

              <span className="mr-emergency-kicker">
                EMERGENCY ASSISTANCE
              </span>

              <h2>
                Need emergency medical assistance?
              </h2>

              <p>
                Get access to emergency contact information and
                ambulance assistance.
              </p>

              <a
                href="tel:112"
                className="mr-primary-button"
              >
                ✚ Call Emergency 112
              </a>

            </div>

            <div className="mr-emergency-art">
              <div className="mr-art-circle">
                <span style={{ fontSize: "65px" }}>🚑</span>
              </div>

              <span className="mr-art-cross">+</span>
            </div>

          </section>

          <EmergencySOS />
          <NearbyAmbulances />

          {/* QUICK ACTIONS */}

          <div className="mr-section-heading">

            <div>
              <h2>Quick Actions</h2>

              <p>
                Access important healthcare services.
              </p>
            </div>

          </div>

          <section className="mr-quick-grid" id="booking">

            <button
              className="mr-action-card"
              onClick={() =>
                showMessage(
                  "Ambulance booking will be enabled after backend integration."
                )
              }
            >
              <span className="mr-action-icon teal">🚑</span>

              <strong>Book Ambulance</strong>

              <small>Request emergency transport</small>

              <span className="mr-card-arrow">→</span>
            </button>

            <button
              className="mr-action-card"
              onClick={() =>
                showMessage(
                  "Hospital discovery will be enabled in the maps integration."
                )
              }
            >
              <span className="mr-action-icon blue">✚</span>

              <strong>Find Hospitals</strong>

              <small>Discover nearby hospitals</small>

              <span className="mr-card-arrow">→</span>
            </button>

            <button
              className="mr-action-card"
              onClick={() => handleNavigation("My Profile")}
            >
              <span className="mr-action-icon violet">♙</span>

              <strong>My Profile</strong>

              <small>View your account information</small>

              <span className="mr-card-arrow">→</span>
            </button>

          </section>

          {/* LOWER SECTIONS */}

          <section className="mr-lower-grid">

            {/* EMERGENCY REQUESTS */}

            <div className="mr-panel">

              <div className="mr-panel-heading">

                <div>
                  <h2>Emergency Requests</h2>

                  <p>
                    Your recent ambulance requests.
                  </p>
                </div>

              </div>

              <div className="mr-empty-state">

                <div className="mr-empty-icon">
                  🚑
                </div>

                <strong>No emergency requests yet</strong>

                <p>
                  Your ambulance booking history will appear
                  here once the booking system is integrated.
                </p>

                <button
                  className="mr-outline-button"
                  onClick={() =>
                    showMessage(
                      "Ambulance booking is coming in the next integration step."
                    )
                  }
                >
                  Explore Booking
                </button>

              </div>

            </div>

            {/* LOCATION */}

            <div className="mr-panel" id="hospitals">

              <div className="mr-panel-heading">

                <div>
                  <h2>Your Location</h2>

                  <p>
                    Location information for future emergency services.
                  </p>
                </div>

              </div>

              <div className="mr-map-placeholder">

                <div className="mr-map-grid"></div>

                <div className="mr-map-pin">
                  <span>+</span>
                </div>

                <span className="mr-map-label">
                  Location preview
                </span>

              </div>

              <button
                className="mr-location-button"
                onClick={detectLocation}
              >
                ⌖ Detect My Location
              </button>

              <p className="mr-muted" style={{ fontSize: "12px" }}>
                {location}
              </p>

            </div>

          </section>

          {/* PROFILE */}

          <section className="mr-panel" id="profile" style={{ marginTop: "17px" }}>

            <div className="mr-panel-heading">

              <div>
                <h2>Account Information</h2>

                <p>Your registered account details.</p>
              </div>

            </div>

            <div className="mr-account-details">

              <span>Full Name</span>
              <strong>{user?.name || "Not available"}</strong>

              <span>Email Address</span>
              <strong>{user?.email || "Not available"}</strong>

              <span>Phone Number</span>
              <strong>{user?.phone || "Not provided"}</strong>

              <span>Account Role</span>
              <strong>{roleLabels[user?.role] || user?.role}</strong>

            </div>

          </section>

          {/* FOOTER */}

          <footer className="mr-footer">

            <span>
              © 2026 MediRescue-AI. All rights reserved.
            </span>

            <span>
              Emergency assistance platform
            </span>

          </footer>

        </main>

        {/* NOTIFICATION */}

        {toast && (
          <div className="mr-toast">
            <span>{toast}</span>

            <button onClick={() => setToast("")}>
              ×
            </button>
          </div>
        )}

      </div>
    );
  }

  // Basic account view for other authenticated roles

  return (
    <main className="mr-other-role">

      <header className="mr-other-header">

        <div className="mr-brand">
          <span className="mr-brand-mark">+</span>
          MediRescue <b>AI</b>
        </div>

       <button className="mr-logout" onClick={handleLogout}>
  Log out
</button>

      </header>

      <section className="mr-other-card">

        <p className="mr-eyebrow">
          ACCOUNT OVERVIEW
        </p>

        <h1>Welcome, {patientName}</h1>

        <p className="mr-muted">
          You are logged in as{" "}
          <strong>
            {roleLabels[user?.role] || user?.role}
          </strong>.
        </p>

        <div className="mr-account-details">

          <span>Name</span>
          <strong>{user?.name}</strong>

          <span>Email</span>
          <strong>{user?.email}</strong>

          <span>Phone</span>
          <strong>{user?.phone || "Not provided"}</strong>

          <span>Role</span>
          <strong>{roleLabels[user?.role] || user?.role}</strong>

        </div>

      </section>

    </main>
  );
}