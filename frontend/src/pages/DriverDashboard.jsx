import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./DriverPortal.css";

const API =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export default function DriverDashboard() {
  const navigate = useNavigate();

  const [driver, setDriver] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [bookingActionId, setBookingActionId] = useState("");

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [gpsStatus, setGpsStatus] = useState("GPS tracking inactive");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const lastLocationSent = useRef(0);

  // ==========================================
  // LOAD DRIVER DASHBOARD
  // ==========================================

  async function load() {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API}/driver/dashboard`, {
        credentials: "include",
      });

      const data = await res.json();

      if (res.status === 401) {
        navigate("/driver/login", { replace: true });
        return;
      }

      if (!res.ok) {
        throw new Error(data.message || "Could not load dashboard.");
      }

      setDriver(data.driver);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // LOAD DRIVER ASSIGNMENTS
  // ==========================================

  async function loadBookings() {
    try {
      const res = await fetch(`${API}/bookings/driver`, {
        method: "GET",
        credentials: "include",
      });

      const data = await res.json();

      if (res.status === 401) {
        navigate("/driver/login", { replace: true });
        return;
      }

      if (!res.ok) {
        throw new Error(data.message || "Unable to load assignments.");
      }

      setBookings(data.bookings || []);
    } catch (err) {
      console.error("Assignment loading error:", err);
    }
  }

  // ==========================================
  // INITIAL LOAD
  // ==========================================

  useEffect(() => {
    load();
    loadBookings();
  }, []);

  // ==========================================
  // AUTOMATIC ASSIGNMENT REFRESH
  // ==========================================

  useEffect(() => {
    const timer = window.setInterval(() => {
      loadBookings();
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  // ==========================================
  // ACCEPT OR REJECT ASSIGNMENT
  // ==========================================

  async function respondToBooking(bookingId, action) {
    const confirmation =
      action === "accept"
        ? "Are you sure you want to accept this emergency assignment?"
        : "Are you sure you want to reject this emergency assignment?";

    if (!window.confirm(confirmation)) {
      return;
    }

    setBookingActionId(bookingId);
    setError("");
    setNotice("");

    try {
      const res = await fetch(
        `${API}/bookings/${bookingId}/respond`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ action }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Unable to update assignment.");
      }

      setNotice(
        data.message ||
          (action === "accept"
            ? "Emergency assignment accepted."
            : "Emergency assignment rejected.")
      );

      await loadBookings();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBookingActionId("");
    }
  }

  // ==========================================
  // CANCEL DRIVER ASSIGNMENT
  // ==========================================

  async function cancelDriverAssignment(bookingId) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this assignment? The ambulance will become available again."
    );

    if (!confirmed) return;

    setBookingActionId(bookingId);
    setError("");
    setNotice("");

    try {
      const res = await fetch(
        `${API}/bookings/${bookingId}/driver-cancel`,
        {
          method: "PATCH",
          credentials: "include",
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Unable to cancel assignment.");
      }

      setNotice(data.message || "Assignment cancelled successfully.");
      await loadBookings();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBookingActionId("");
    }
  }

  // ==========================================
  // AUTOMATIC GPS TRACKING
  // ==========================================

  useEffect(() => {
    if (
      !driver ||
      driver.verificationStatus !== "approved" ||
      driver.availability !== "available"
    ) {
      setGpsStatus("GPS tracking inactive");
      return;
    }

    if (!navigator.geolocation) {
      setGpsStatus("GPS is not supported by this browser.");
      return;
    }

    let active = true;

    setGpsStatus("Waiting for GPS location...");

    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        if (!active) return;

        const now = Date.now();

        // Send location approximately every 10 seconds.
        if (now - lastLocationSent.current < 10000) {
          return;
        }

        lastLocationSent.current = now;

        const { latitude, longitude } = position.coords;

        try {
          const res = await fetch(`${API}/driver/location`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
              latitude,
              longitude,
            }),
          });

          const data = await res.json();

          if (!res.ok) {
            throw new Error(data.message || "GPS update failed.");
          }

          if (active) {
            setGpsStatus(
              `GPS active | ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
            );
          }
        } catch (err) {
          if (active) {
            setGpsStatus(err.message);
          }
        }
      },

      (gpsError) => {
        if (!active) return;

        const messages = {
          1: "Location permission denied. Please allow location access.",
          2: "GPS position is currently unavailable.",
          3: "GPS request timed out. Waiting for another update.",
        };

        setGpsStatus(
          messages[gpsError.code] || "Unable to access GPS location."
        );
      },

      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );

    return () => {
      active = false;
      navigator.geolocation.clearWatch(watchId);
    };
  }, [driver?.verificationStatus, driver?.availability]);

  // ==========================================
  // UPDATE AVAILABILITY
  // ==========================================

  async function availability(value) {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const res = await fetch(`${API}/driver/availability`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          availability: value,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Could not update availability.");
      }

      setDriver((previous) => ({
        ...previous,
        availability: data.availability || value,
      }));

      setNotice(data.message || "Availability updated.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // LOGOUT
  // ==========================================

  async function logout() {
    try {
      await fetch(`${API}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      navigate("/driver/login", {
        replace: true,
      });
    }
  }

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <main className="dp-page">
        <section className="dp-card">
          Loading dashboard...
        </section>
      </main>
    );
  }

  // ==========================================
  // EMERGENCY ASSIGNMENTS
  // ==========================================

  const activeEmergencyBookings = bookings.filter((booking) => {
    return (
      booking.bookingType === "emergency" &&
      !["completed", "cancelled", "rejected"].includes(booking.status)
    );
  });

  // ==========================================
  // DASHBOARD UI
  // ==========================================

  return (
    <main className="dp-dashboard">
      <header className="dp-topbar">
        <Link className="dp-brand" to="/">
          MediRescue <span>AI</span>
        </Link>

        <button className="dp-secondary" onClick={logout}>
          Log out
        </button>
      </header>

      <section className="dp-dashboard-inner">
        <p className="dp-eyebrow">
          AMBULANCE PARTNER PORTAL
        </p>

        <h1>Driver dashboard</h1>

        <p className="dp-subtitle">
          Manage your driver profile and emergency assignments.
        </p>

        {error && (
          <div className="dp-alert">{error}</div>
        )}

        {notice && (
          <div className="dp-success">{notice}</div>
        )}

        {driver && (
          <>
            {/* DRIVER SUMMARY */}

            <div className="dp-summary">
              <div>
                <span>Driver</span>
                <strong>{driver.name || "Driver"}</strong>
              </div>

              <div>
                <span>Verification</span>
                <strong className={`dp-status ${driver.verificationStatus}`}>
                  {driver.verificationStatus}
                </strong>
              </div>

              <div>
                <span>Availability</span>
                <strong>{driver.availability}</strong>
              </div>
            </div>

            {/* EMERGENCY ASSIGNMENTS */}

            <section className="dp-panel">
              <h2>Emergency Assignments</h2>

              <p className="dp-subtitle">
                New emergency assignments appear here automatically.
              </p>

              {activeEmergencyBookings.length === 0 ? (
                <p>
                  No active emergency assignments at the moment.
                </p>
              ) : (
                activeEmergencyBookings.map((booking) => {
                  const patient = booking.patient || {};
                  const pickup = booking.pickupLocation || {};
                  const ambulance = booking.ambulance || {};

                  const latitude = pickup.latitude;
                  const longitude = pickup.longitude;

                  const hasLocation =
                    Number.isFinite(Number(latitude)) &&
                    Number.isFinite(Number(longitude));

                  const mapUrl = hasLocation
                    ? `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
                    : null;

                  return (
                    <div
                      key={booking._id}
                      className="dp-panel"
                      style={{
                        marginTop: "16px",
                        border: "1px solid #d8dee8",
                      }}
                    >
                      <h3>
                        Emergency Request
                      </h3>

                      <dl className="dp-details">
                        <dt>Booking ID</dt>
                        <dd>{booking._id}</dd>

                        <dt>Patient name</dt>
                        <dd>{patient.name || "Not available"}</dd>

                        <dt>Patient phone</dt>
                        <dd>{patient.phone || "Not available"}</dd>

                        <dt>Ambulance registration</dt>
                        <dd>
                          {ambulance.vehicleRegistrationNumber ||
                            ambulance.registrationNumber ||
                            "Not available"}
                        </dd>

                        <dt>Booking status</dt>
                        <dd>
                          <strong>{booking.status}</strong>
                        </dd>

                        <dt>Emergency notes</dt>
                        <dd>
                          {booking.patientNotes || "No additional notes"}
                        </dd>

                        <dt>Pickup latitude</dt>
                        <dd>{latitude ?? "Not available"}</dd>

                        <dt>Pickup longitude</dt>
                        <dd>{longitude ?? "Not available"}</dd>
                      </dl>

                      {mapUrl && (
                        <p>
                          <a
                            href={mapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Open patient location in Google Maps
                          </a>
                        </p>
                      )}

                      {booking.status === "pending" && (
                        <div className="dp-actions">
                          <button
                            className="dp-primary"
                            disabled={bookingActionId === booking._id}
                            onClick={() =>
                              respondToBooking(booking._id, "accept")
                            }
                          >
                            {bookingActionId === booking._id
                              ? "Please wait..."
                              : "Accept Assignment"}
                          </button>

                          <button
                            className="dp-secondary"
                            disabled={bookingActionId === booking._id}
                            onClick={() =>
                              respondToBooking(booking._id, "reject")
                            }
                          >
                            Reject Assignment
                          </button>
                        </div>
                      )}

                      {booking.status !== "pending" && (
                        <p className="dp-success">
                          Assignment status: {booking.status}
                        </p>
                      )}

                      {["pending", "accepted"].includes(booking.status) && (
                        <div className="dp-actions">
                          <button
                            className="dp-secondary"
                            disabled={bookingActionId === booking._id}
                            onClick={() =>
                              cancelDriverAssignment(booking._id)
                            }
                          >
                            {bookingActionId === booking._id
                              ? "Please wait..."
                              : "Cancel Assignment"}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </section>

            {/* GPS STATUS */}

            <section className="dp-panel">
              <h2>Live GPS Tracking</h2>

              <p>{gpsStatus}</p>

              {driver.availability === "available" &&
                driver.verificationStatus === "approved" && (
                  <p className="dp-subtitle">
                    Keep this dashboard open and allow location access
                    to share your ambulance location.
                  </p>
                )}
            </section>

            {/* PROFILE MANAGEMENT */}

            <section className="dp-panel">
              <div className="dp-actions">
                <div>
                  <h2>Manage your profile</h2>
                  <p>
                    Update your personal information and ambulance details.
                  </p>
                </div>

                <Link
                  to="/driver/edit-profile"
                  className="dp-primary"
                  style={{
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  Edit Profile
                </Link>
              </div>
            </section>

            {/* PERSONAL INFORMATION */}

            <section className="dp-panel">
              <h2>Personal Information</h2>

              <dl className="dp-details">
                <dt>Name</dt>
                <dd>{driver.name || "—"}</dd>

                <dt>Email</dt>
                <dd>{driver.email || "—"}</dd>

                <dt>Phone</dt>
                <dd>{driver.phone || "—"}</dd>

                <dt>Driving licence</dt>
                <dd>{driver.licenseNumber || "—"}</dd>
              </dl>
            </section>

            {/* AMBULANCE INFORMATION */}

            <section className="dp-panel">
              <h2>Ambulance Details</h2>

              <dl className="dp-details">
                <dt>Ambulance type</dt>
                <dd>{driver.ambulanceType || "—"}</dd>

                <dt>Vehicle registration</dt>
                <dd>{driver.vehicleRegistrationNumber || "—"}</dd>

                <dt>Ambulance model</dt>
                <dd>{driver.ambulanceModel || "—"}</dd>

                <dt>Manufacturing year</dt>
                <dd>{driver.manufacturingYear || "—"}</dd>

                <dt>Patient capacity</dt>
                <dd>{driver.patientCapacity || "—"}</dd>
              </dl>
            </section>

            {/* EQUIPMENT */}

            <section className="dp-panel">
              <h2>Available Medical Equipment</h2>

              {driver.equipment?.length > 0 ? (
                <ul>
                  {driver.equipment.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p>No equipment information added.</p>
              )}
            </section>

            {/* DOCUMENT DETAILS */}

            <section className="dp-panel">
              <h2>Vehicle Document Details</h2>

              <dl className="dp-details">
                <dt>Insurance expiry</dt>
                <dd>
                  {driver.insuranceExpiry
                    ? new Date(driver.insuranceExpiry).toLocaleDateString()
                    : "—"}
                </dd>

                <dt>Fitness certificate expiry</dt>
                <dd>
                  {driver.fitnessCertificateExpiry
                    ? new Date(
                        driver.fitnessCertificateExpiry
                      ).toLocaleDateString()
                    : "—"}
                </dd>

                <dt>Permit expiry</dt>
                <dd>
                  {driver.permitExpiry
                    ? new Date(driver.permitExpiry).toLocaleDateString()
                    : "—"}
                </dd>
              </dl>
            </section>

            {/* AVAILABILITY */}

            <section className="dp-panel">
              <h2>Availability</h2>

              {driver.verificationStatus !== "approved" ? (
                <p>
                  Your account is{" "}
                  <strong>{driver.verificationStatus}</strong>.
                  You can become available after admin approval.
                </p>
              ) : (
                <div className="dp-actions">
                  <button
                    className="dp-primary"
                    disabled={
                      saving || driver.availability === "available"
                    }
                    onClick={() => availability("available")}
                  >
                    Go available
                  </button>

                  <button
                    className="dp-secondary"
                    disabled={
                      saving || driver.availability === "offline"
                    }
                    onClick={() => availability("offline")}
                  >
                    Go offline
                  </button>
                </div>
              )}
            </section>
          </>
        )}

        <p className="dp-disclaimer">
          Development build only; this is not a live emergency dispatch
          service. In an emergency in India, call 112.
        </p>
      </section>
    </main>
  );
}