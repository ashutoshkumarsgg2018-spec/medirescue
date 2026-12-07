import React, { useCallback, useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./NearbyAmbulances.css";

const API_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

const patientIcon = L.divIcon({
  className: "mr-patient-marker",
  html: "📍",
  iconSize: [34, 34],
  iconAnchor: [17, 30],
});

const ambulanceIcon = L.divIcon({
  className: "mr-ambulance-marker",
  html: "🚑",
  iconSize: [38, 38],
  iconAnchor: [19, 19],
});

const ACTIVE_BOOKING_STATUSES = [
  "pending",
  "accepted",
  "driver_arriving",
  "arrived",
  "in_progress",
];

function MapUpdater({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.panTo(position);
    }
  }, [position, map]);

  return null;
}

export default function NearbyAmbulances() {
  const [patientLocation, setPatientLocation] = useState(null);
  const [ambulances, setAmbulances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [activeSOS, setActiveSOS] = useState(null);
  const [patientBookings, setPatientBookings] = useState([]);
  const [bookingLoading, setBookingLoading] = useState({});
  const [bookingMessage, setBookingMessage] = useState("");
  const [bookingError, setBookingError] = useState("");

  // ------------------------------------------
  // FETCH NEARBY AMBULANCES
  // ------------------------------------------

  const fetchAmbulances = useCallback(async (latitude, longitude) => {
    try {
      const response = await fetch(
        `${API_URL}/ambulances/nearby?latitude=${latitude}&longitude=${longitude}&radius=10`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to find nearby ambulances."
        );
      }

      setAmbulances(data.ambulances || []);
      setLastUpdated(new Date());
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load nearby ambulances.");
    } finally {
      setLoading(false);
    }
  }, []);

  // ------------------------------------------
  // FETCH PATIENT BOOKINGS
  // ------------------------------------------

  const fetchPatientBookings = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/bookings/patient`, {
        method: "GET",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to retrieve bookings.");
      }

      setPatientBookings(data.bookings || []);
    } catch (err) {
      console.error("Patient booking retrieval error:", err);
    }
  }, []);

  // ------------------------------------------
  // FETCH ACTIVE SOS REQUEST
  // ------------------------------------------

  const fetchActiveSOS = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/emergencies/my`, {
        method: "GET",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to retrieve SOS requests.");
      }

      const emergencies = data.emergencies || [];

      const activeEmergency = emergencies.find((emergency) =>
        ["pending", "acknowledged"].includes(emergency.status)
      );

      setActiveSOS(activeEmergency || null);
    } catch (err) {
      console.error("Active SOS retrieval error:", err);
    }
  }, []);

  // ------------------------------------------
  // GPS LOCATION TRACKING
  // ------------------------------------------

  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Your browser does not support GPS location.");
      setLoading(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        setPatientLocation([latitude, longitude]);
      },
      () => {
        setError("Location permission denied or GPS unavailable.");
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  // ------------------------------------------
  // REFRESH AMBULANCE DISCOVERY
  // ------------------------------------------

  useEffect(() => {
    if (!patientLocation) return;

    const [latitude, longitude] = patientLocation;

    fetchAmbulances(latitude, longitude);

    const intervalId = setInterval(() => {
      fetchAmbulances(latitude, longitude);
    }, 10000);

    return () => clearInterval(intervalId);
  }, [patientLocation, fetchAmbulances]);

  // ------------------------------------------
  // LOAD PATIENT BOOKING AND SOS DATA
  // ------------------------------------------

  useEffect(() => {
    fetchPatientBookings();
    fetchActiveSOS();

    const intervalId = setInterval(() => {
      fetchPatientBookings();
      fetchActiveSOS();
    }, 10000);

    return () => clearInterval(intervalId);
  }, [fetchPatientBookings, fetchActiveSOS]);

  // ------------------------------------------
  // FORMAT DISTANCE
  // ------------------------------------------

  const formatDistance = (distance) => {
    if (
      typeof distance !== "number" ||
      !Number.isFinite(distance)
    ) {
      return "Distance unavailable";
    }

    if (distance < 0.01) {
      return "Less than 0.01 km away";
    }

    return `${distance.toFixed(2)} km away`;
  };

  // ------------------------------------------
  // CHECK ACTIVE BOOKING
  // ------------------------------------------

  const activeBooking = patientBookings.find((booking) =>
    ACTIVE_BOOKING_STATUSES.includes(booking.status)
  );

  // ------------------------------------------
  // CREATE NORMAL OR EMERGENCY BOOKING
  // ------------------------------------------

  const handleBooking = async (ambulance, bookingType) => {
    if (!patientLocation) {
      setBookingError("Your GPS location is required for booking.");
      return;
    }

    if (bookingType === "emergency" && !activeSOS) {
      setBookingError(
        "No active SOS request found. Submit an SOS request first."
      );
      return;
    }

    if (activeBooking) {
      setBookingError(
        "You already have an active ambulance booking."
      );
      return;
    }

    const ambulanceId = ambulance.ambulanceId;

    if (!ambulanceId) {
      setBookingError("Invalid ambulance information.");
      return;
    }

    setBookingLoading((previous) => ({
      ...previous,
      [ambulanceId]: true,
    }));

    setBookingError("");
    setBookingMessage("");

    try {
      const [latitude, longitude] = patientLocation;

      const requestBody = {
        ambulanceId,
        bookingType,
        pickupLocation: {
          latitude,
          longitude,
          address: "Current GPS Location",
        },
        destination: "Nearest Hospital",
        patientNotes:
          bookingType === "emergency"
            ? "Emergency assistance required."
            : "Patient requires medical assistance.",
      };

      if (bookingType === "emergency") {
        requestBody.emergencyRequestId = activeSOS._id;
      }

      const response = await fetch(`${API_URL}/bookings`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to create ambulance booking."
        );
      }

      setBookingMessage(
        bookingType === "emergency"
          ? "Emergency ambulance booking request sent successfully."
          : "Ambulance booking request sent successfully."
      );

      await fetchPatientBookings();
      await fetchAmbulances(latitude, longitude);
    } catch (err) {
      setBookingError(
        err.message || "Something went wrong while booking."
      );
    } finally {
      setBookingLoading((previous) => ({
        ...previous,
        [ambulanceId]: false,
      }));
    }
  };

  // ------------------------------------------
  // CANCEL BOOKING
  // ------------------------------------------

  const handleCancelBooking = async (bookingId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this ambulance booking?"
    );

    if (!confirmed) return;

    setBookingError("");
    setBookingMessage("");

    try {
      const response = await fetch(
        `${API_URL}/bookings/${bookingId}/cancel`,
        {
          method: "PATCH",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to cancel booking."
        );
      }

      setBookingMessage("Ambulance booking cancelled successfully.");

      await fetchPatientBookings();

      if (patientLocation) {
        await fetchAmbulances(
          patientLocation[0],
          patientLocation[1]
        );
      }
    } catch (err) {
      setBookingError(
        err.message || "Unable to cancel booking."
      );
    }
  };

  // ------------------------------------------
  // BOOKING STATUS LABEL
  // ------------------------------------------

  const formatStatus = (status) => {
    const labels = {
      pending: "Waiting for driver response",
      accepted: "Booking accepted",
      driver_arriving: "Driver is arriving",
      arrived: "Driver has arrived",
      in_progress: "Trip in progress",
      completed: "Trip completed",
      cancelled: "Booking cancelled",
      rejected: "Booking rejected",
    };

    return labels[status] || status;
  };

  // ------------------------------------------
  // RENDER
  // ------------------------------------------

  return (
    <section className="mr-nearby-section">

      <div className="mr-nearby-heading">
        <div>
          <span className="mr-nearby-kicker">
            LIVE AMBULANCE DISCOVERY
          </span>

          <h2>Nearby Ambulances</h2>

          <p>
            Find available ambulances around your current location.
          </p>
        </div>

        <span className="mr-nearby-count">
          {ambulances.length} Available
        </span>
      </div>

      {error && (
        <div className="mr-nearby-error">
          {error}
        </div>
      )}

      {bookingError && (
        <div className="mr-nearby-error">
          {bookingError}
        </div>
      )}

      {bookingMessage && (
        <div className="mr-booking-success">
          {bookingMessage}
        </div>
      )}

      {loading && (
        <p className="mr-nearby-loading">
          Detecting location and finding ambulances...
        </p>
      )}

      {/* ACTIVE SOS INFORMATION */}

      {activeSOS && (
        <div className="mr-active-sos">
          <strong>Active Emergency Request Found</strong>

          <p>
            SOS ID: {activeSOS._id}
          </p>

          <p>
            Status: {activeSOS.status}
          </p>

          <small>
            You can request an emergency ambulance directly from an ambulance card.
          </small>
        </div>
      )}

      {/* PATIENT MAP */}

      {patientLocation && (
        <div className="mr-nearby-map">
          <MapContainer
            center={patientLocation}
            zoom={14}
            scrollWheelZoom
            className="mr-leaflet-map"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <MapUpdater position={patientLocation} />

            <Marker
              position={patientLocation}
              icon={patientIcon}
            >
              <Popup>Your current location</Popup>
            </Marker>

            <Circle
              center={patientLocation}
              radius={10000}
              pathOptions={{
                color: "#0878e8",
                fillOpacity: 0.04,
              }}
            />

            {ambulances.map((ambulance) => {
              if (
                !ambulance.location ||
                !Number.isFinite(ambulance.location.latitude) ||
                !Number.isFinite(ambulance.location.longitude)
              ) {
                return null;
              }

              return (
                <Marker
                  key={ambulance.ambulanceId}
                  position={[
                    ambulance.location.latitude,
                    ambulance.location.longitude,
                  ]}
                  icon={ambulanceIcon}
                >
                  <Popup>
                    <strong>{ambulance.driverName}</strong>
                    <br />
                    {ambulance.ambulanceType}
                    <br />
                    {formatDistance(ambulance.distanceInKm)}
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>
      )}

      {/* CURRENT BOOKING */}

      {activeBooking && (
        <div className="mr-current-booking">
          <div>
            <span className="mr-nearby-kicker">
              YOUR ACTIVE BOOKING
            </span>

            <h3>
              {activeBooking.bookingType === "emergency"
                ? "Emergency Ambulance"
                : "Normal Ambulance Booking"}
            </h3>
          </div>

          <p>
            Booking ID: {activeBooking._id}
          </p>

          <div className="mr-booking-status">
            {formatStatus(activeBooking.status)}
          </div>

          {activeBooking.driver && (
            <p>
              Driver:{" "}
              {activeBooking.driver.name || "Assigned driver"}
            </p>
          )}

          {activeBooking.driver?.phone && (
            <p>
              Driver phone: {activeBooking.driver.phone}
            </p>
          )}

          {["pending", "accepted"].includes(activeBooking.status) && (
            <button
              type="button"
              className="mr-cancel-booking-button"
              onClick={() => handleCancelBooking(activeBooking._id)}
            >
              Cancel Booking
            </button>
          )}

          <small>
            Booking status refreshes automatically every 10 seconds.
          </small>
        </div>
      )}

      {/* AMBULANCE LIST */}

      <div className="mr-nearby-list-heading">
        <h3>Available Ambulances</h3>
        <span>Search radius: 10 km</span>
      </div>

      {!loading && ambulances.length === 0 && !error && (
        <div className="mr-nearby-empty">
          No available ambulances found within 10 km.
        </div>
      )}

      <div className="mr-ambulance-list">

        {ambulances.map((ambulance) => {
          const ambulanceId = ambulance.ambulanceId;

          const isBooking = bookingLoading[ambulanceId];

          const imageUrl =
            ambulance.vehicleImage ||
            "/images/ambulances/default-ambulance.jpg";

          return (
            <article
              className="mr-ambulance-card"
              key={ambulanceId}
            >

              {/* VEHICLE IMAGE */}

              <div className="mr-ambulance-image-container">
                <img
                  src={imageUrl}
                  alt={ambulance.ambulanceModel || "Ambulance"}
                  className="mr-ambulance-image"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src =
                      "/images/ambulances/default-ambulance.jpg";
                  }}
                />
              </div>

              {/* DRIVER DETAILS */}

              <div className="mr-ambulance-card-top">
                <span className="mr-ambulance-symbol">
                  🚑
                </span>

                <div>
                  <h3>{ambulance.driverName}</h3>
                  <p>{ambulance.ambulanceType}</p>
                </div>

                <strong className="mr-ambulance-distance">
                  {formatDistance(ambulance.distanceInKm)}
                </strong>
              </div>

              {/* VEHICLE DETAILS */}

              <div className="mr-ambulance-details">

                <span>Vehicle Registration</span>

                <strong>
                  {ambulance.vehicleRegistrationNumber || "Not provided"}
                </strong>

                <span>Ambulance Model</span>

                <strong>
                  {ambulance.ambulanceModel || "Not provided"}
                </strong>

                <span>Patient Capacity</span>

                <strong>
                  {ambulance.patientCapacity || "Not specified"}
                </strong>

              </div>

              {/* EQUIPMENT */}

              <div className="mr-ambulance-equipment">
                <strong>Emergency Equipment</strong>

                <p>
                  {ambulance.equipment?.length
                    ? ambulance.equipment.join(", ")
                    : "Equipment details not provided"}
                </p>
              </div>

              {/* BOOKING BUTTONS */}

              <div className="mr-ambulance-booking-actions">

                <button
                  type="button"
                  className="mr-normal-booking-button"
                  disabled={
                    isBooking ||
                    Boolean(activeBooking)
                  }
                  onClick={() =>
                    handleBooking(ambulance, "normal")
                  }
                >
                  {isBooking
                    ? "Processing..."
                    : "Book Ambulance"}
                </button>

                <button
                  type="button"
                  className="mr-emergency-booking-button"
                  disabled={
                    isBooking ||
                    Boolean(activeBooking) ||
                    !activeSOS
                  }
                  onClick={() =>
                    handleBooking(ambulance, "emergency")
                  }
                  title={
                    !activeSOS
                      ? "Submit an SOS request first."
                      : "Book this ambulance for your active emergency."
                  }
                >
                  Emergency Booking
                </button>

                {!activeSOS && (
                  <small>
                    Submit an SOS request before using emergency booking.
                  </small>
                )}

              </div>

            </article>
          );
        })}

      </div>

      <p className="mr-nearby-updated">
        {lastUpdated
          ? `Last updated: ${lastUpdated.toLocaleTimeString()} · Refreshes every 10 seconds`
          : "Waiting for location data..."}
      </p>

    </section>
  );
}