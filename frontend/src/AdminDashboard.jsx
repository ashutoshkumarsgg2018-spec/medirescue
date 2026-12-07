import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AdminEmergencyPanel from "../components/AdminEmergencyPanel";
import "./AdminDashboard.css";

const API_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState("");

  // Fetch all registered drivers
  const fetchDrivers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/admin/drivers`, {
        method: "GET",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch drivers.");
      }

      setDrivers(data.drivers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  // Approve or reject a driver
  const updateVerification = async (driverId, action) => {
    const actionLabel = action === "approve" ? "approve" : "reject";

    if (
      !window.confirm(
        `Are you sure you want to ${actionLabel} this driver?`
      )
    ) {
      return;
    }

    try {
      setActionId(driverId);
      setMessage("");
      setError("");

      const response = await fetch(
        `${API_URL}/admin/drivers/${driverId}/${action}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Action failed.");
      }

      setMessage(data.message || "Driver updated successfully.");
      await fetchDrivers();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionId(null);
    }
  };

  // Admin logout
  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  // Driver statistics
  const pending = drivers.filter(
    (driver) => driver.verificationStatus === "pending"
  ).length;

  const approved = drivers.filter(
    (driver) => driver.verificationStatus === "approved"
  ).length;

  const rejected = drivers.filter(
    (driver) => driver.verificationStatus === "rejected"
  ).length;

  // Driver filtering
  const filteredDrivers =
    filter === "all"
      ? drivers
      : drivers.filter(
          (driver) => driver.verificationStatus === filter
        );

  const adminName = user?.name || "Administrator";

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-icon">+</span>

          <div>
            <strong>MediRescue AI</strong>
            <small>ADMINISTRATION</small>
          </div>
        </div>

        <div className="admin-nav-label">MAIN MENU</div>

        <div className="admin-nav-item active">
          <span>▦</span> Dashboard
        </div>

        <div className="admin-nav-item">
          <span>🚑</span> Driver Management
        </div>

        <div className="admin-sidebar-bottom">
          <div className="admin-sidebar-note">
            <strong>System Status</strong>
            <p>Admin verification panel</p>
            <span className="admin-online-dot">● Active</span>
          </div>

          <button className="admin-logout" onClick={handleLogout}>
            ↪ Log out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <p>Administration / Overview</p>
            <h1>Admin Dashboard</h1>
          </div>

          <div className="admin-profile">
            <div className="admin-avatar">
              {adminName.charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{adminName}</strong>
              <small>Administrator</small>
            </div>
          </div>
        </header>

        {/* Welcome Section */}
        <section className="admin-welcome">
          <div>
            <span>ADMINISTRATION PANEL</span>
            <h2>Welcome back, {adminName.split(" ")[0]}!</h2>

            <p>
              Manage ambulance drivers and review their verification
              requests.
            </p>
          </div>

          <button
            className="admin-refresh"
            onClick={fetchDrivers}
            disabled={loading}
          >
            ↻ Refresh Data
          </button>
        </section>

        {/* Driver Statistics */}
        <section className="admin-stats">
          <div className="admin-stat-card">
            <span className="stat-icon blue">🚑</span>
            <p>Total Drivers</p>
            <h2>{drivers.length}</h2>
            <small>Registered drivers</small>
          </div>

          <div className="admin-stat-card">
            <span className="stat-icon orange">◷</span>
            <p>Pending Verification</p>
            <h2>{pending}</h2>
            <small>Awaiting review</small>
          </div>

          <div className="admin-stat-card">
            <span className="stat-icon green">✓</span>
            <p>Approved Drivers</p>
            <h2>{approved}</h2>
            <small>Verified accounts</small>
          </div>

          <div className="admin-stat-card">
            <span className="stat-icon red">✕</span>
            <p>Rejected Drivers</p>
            <h2>{rejected}</h2>
            <small>Rejected applications</small>
          </div>
        </section>

        {/* Emergency SOS Management */}
        <AdminEmergencyPanel />

        {/* Success Message */}
        {message && (
          <div className="admin-success-message">
            ✓ {message}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="admin-error-message">
            {error}
          </div>
        )}

        {/* Driver Management */}
        <section className="admin-table-panel">
          <div className="admin-table-heading">
            <div>
              <h2>Driver Management</h2>
              <p>
                Review and manage registered ambulance drivers.
              </p>
            </div>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="all">All Drivers</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {loading ? (
            <div className="admin-empty">
              Loading driver records...
            </div>
          ) : filteredDrivers.length === 0 ? (
            <div className="admin-empty">
              No drivers found in this category.
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Driver</th>
                    <th>License Number</th>
                    <th>Vehicle Number</th>
                    <th>Ambulance Type</th>
                    <th>Availability</th>
                    <th>Verification</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredDrivers.map((driver) => (
                    <tr key={driver._id}>
                      <td>
                        <strong>
                          {driver.user?.name || "Unknown"}
                        </strong>
                        <small>
                          {driver.user?.email || "No email"}
                        </small>
                      </td>

                      <td>{driver.licenseNumber}</td>

                      <td>
                        {driver.vehicleRegistrationNumber}
                      </td>

                      <td>{driver.ambulanceType}</td>

                      <td>
                        <span
                          className={`admin-badge ${driver.availability}`}
                        >
                          {driver.availability}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`admin-badge ${driver.verificationStatus}`}
                        >
                          {driver.verificationStatus}
                        </span>
                      </td>

                      <td>
                        {driver.verificationStatus === "pending" ? (
                          <div className="admin-actions">
                            <button
                              className="approve-button"
                              disabled={actionId === driver._id}
                              onClick={() =>
                                updateVerification(
                                  driver._id,
                                  "approve"
                                )
                              }
                            >
                              Approve
                            </button>

                            <button
                              className="reject-button"
                              disabled={actionId === driver._id}
                              onClick={() =>
                                updateVerification(
                                  driver._id,
                                  "reject"
                                )
                              }
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="admin-no-action">
                            No action
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="admin-footer">
          © 2026 MediRescue AI · Administration Panel
        </footer>
      </main>
    </div>
  );
}