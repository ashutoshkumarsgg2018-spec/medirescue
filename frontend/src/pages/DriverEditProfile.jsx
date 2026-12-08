import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./DriverPortal.css";

const API =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

const equipmentOptions = [
  "Oxygen Cylinder",
  "Ventilator",
  "Defibrillator",
  "First-Aid Kit",
  "Stretcher",
  "Suction Machine",
  "Basic Emergency Medicines"
];

const initialForm = {
  name: "",
  email: "",
  phone: "",
  licenseNumber: "",
  vehicleRegistrationNumber: "",
  ambulanceType: "Basic Life Support",
  ambulanceModel: "",
  manufacturingYear: "",
  patientCapacity: "",
  equipment: [],
  insuranceExpiry: "",
  fitnessCertificateExpiry: "",
  permitExpiry: ""
};

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString().slice(0, 10);
}

export default function DriverEditProfile() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Load existing driver information
  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch(`${API}/driver/dashboard`, {
          credentials: "include"
        });

        const data = await res.json();

        if (res.status === 401) {
          navigate("/driver/login", { replace: true });
          return;
        }

        if (!res.ok) {
          throw new Error(data.message || "Could not load driver profile.");
        }

        const driver = data.driver;

        setForm({
          name: driver.name || "",
          email: driver.email || "",
          phone: driver.phone || "",
          licenseNumber: driver.licenseNumber || "",
          vehicleRegistrationNumber:
            driver.vehicleRegistrationNumber || "",
          ambulanceType:
            driver.ambulanceType || "Basic Life Support",
          ambulanceModel: driver.ambulanceModel || "",
          manufacturingYear: driver.manufacturingYear ?? "",
          patientCapacity: driver.patientCapacity ?? "",
          equipment: driver.equipment || [],
          insuranceExpiry: formatDate(driver.insuranceExpiry),
          fitnessCertificateExpiry:
            formatDate(driver.fitnessCertificateExpiry),
          permitExpiry: formatDate(driver.permitExpiry)
        });

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [navigate]);

  function change(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  function toggleEquipment(item) {
    setForm((previous) => ({
      ...previous,
      equipment: previous.equipment.includes(item)
        ? previous.equipment.filter((equipment) => equipment !== item)
        : [...previous.equipment, item]
    }));
  }

  // Save updated driver information
  async function submit(e) {
    e.preventDefault();

    setError("");
    setNotice("");
    setSaving(true);

    try {
      const payload = {
        name: form.name,
        phone: form.phone,
        licenseNumber: form.licenseNumber,
        vehicleRegistrationNumber: form.vehicleRegistrationNumber,
        ambulanceType: form.ambulanceType,
        ambulanceModel: form.ambulanceModel,
        manufacturingYear: form.manufacturingYear,
        patientCapacity: form.patientCapacity,
        equipment: form.equipment,
        insuranceExpiry: form.insuranceExpiry,
        fitnessCertificateExpiry: form.fitnessCertificateExpiry,
        permitExpiry: form.permitExpiry
      };

      const res = await fetch(`${API}/driver/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (res.status === 401) {
        navigate("/driver/login", { replace: true });
        return;
      }

      if (!res.ok) {
        throw new Error(data.message || "Could not update profile.");
      }

      setNotice(data.message || "Profile updated successfully.");

      setTimeout(() => {
        navigate("/driver/dashboard", { replace: true });
      }, 1200);

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="dp-page">
        <section className="dp-card">
          Loading your profile...
        </section>
      </main>
    );
  }

  return (
    <main className="dp-page">

      <section className="dp-card dp-wide">

        <Link className="dp-brand" to="/">
          MediRescue <span>AI</span>
        </Link>

        <p className="dp-eyebrow">
          AMBULANCE PARTNER PORTAL
        </p>

        <h1>Edit Driver Profile</h1>

        <p className="dp-subtitle">
          Update your personal information, ambulance details
          and vehicle documents.
        </p>

        {error && (
          <div className="dp-alert">
            {error}
          </div>
        )}

        {notice && (
          <div className="dp-success">
            {notice}
          </div>
        )}

        <form className="dp-form-grid" onSubmit={submit}>

          {/* PERSONAL INFORMATION */}

          <div className="dp-full">
            <h3>Personal Information</h3>
          </div>

          <div>
            <label>Full name</label>
            <input
              name="name"
              value={form.name}
              onChange={change}
              required
            />
          </div>

          <div>
            <label>Email address</label>
            <input
              type="email"
              value={form.email}
              disabled
            />
          </div>

          <div>
            <label>Phone number</label>
            <input
              name="phone"
              type="tel"
              value={form.phone}
              onChange={change}
              required
            />
          </div>

          {/* DRIVER INFORMATION */}

          <div className="dp-full">
            <h3>Driver Information</h3>
          </div>

          <div>
            <label>Driving licence number</label>
            <input
              name="licenseNumber"
              value={form.licenseNumber}
              onChange={change}
              required
            />
          </div>

          <div>
            <label>Ambulance registration number</label>
            <input
              name="vehicleRegistrationNumber"
              value={form.vehicleRegistrationNumber}
              onChange={change}
              required
            />
          </div>

          {/* AMBULANCE DETAILS */}

          <div className="dp-full">
            <h3>Ambulance Details</h3>
          </div>

          <div>
            <label>Ambulance type</label>
            <select
              name="ambulanceType"
              value={form.ambulanceType}
              onChange={change}
              required
            >
              <option value="Basic Life Support">
                Basic Life Support
              </option>

              <option value="Advanced Life Support">
                Advanced Life Support
              </option>

              <option value="Patient Transport">
                Patient Transport
              </option>
            </select>
          </div>

          <div>
            <label>Ambulance model</label>
            <input
              name="ambulanceModel"
              value={form.ambulanceModel}
              onChange={change}
              placeholder="e.g. Force Traveller"
            />
          </div>

          <div>
            <label>Manufacturing year</label>
            <input
              name="manufacturingYear"
              type="number"
              min="1980"
              max={new Date().getFullYear()}
              value={form.manufacturingYear}
              onChange={change}
            />
          </div>

          <div>
            <label>Patient capacity</label>
            <input
              name="patientCapacity"
              type="number"
              min="1"
              max="10"
              value={form.patientCapacity}
              onChange={change}
            />
          </div>

          {/* MEDICAL EQUIPMENT */}

          <div className="dp-full">
            <h3>Available Medical Equipment</h3>

            <p className="dp-subtitle">
              Select all equipment currently available in your ambulance.
            </p>

            <div className="dp-equipment-grid">
              {equipmentOptions.map((item) => (
                <label
                  key={item}
                  className="dp-equipment-option"
                >
                  <input
                    type="checkbox"
                    checked={form.equipment.includes(item)}
                    onChange={() => toggleEquipment(item)}
                  />

                  <span>{item}</span>
                </label>
              ))}
            </div>
          </div>

          {/* DOCUMENT INFORMATION */}

          <div className="dp-full">
            <h3>Vehicle Document Details</h3>

            <p className="dp-subtitle">
              Correct your vehicle document expiry dates.
            </p>
          </div>

          <div>
            <label>Insurance expiry date</label>
            <input
              name="insuranceExpiry"
              type="date"
              value={form.insuranceExpiry}
              onChange={change}
            />
          </div>

          <div>
            <label>Fitness certificate expiry date</label>
            <input
              name="fitnessCertificateExpiry"
              type="date"
              value={form.fitnessCertificateExpiry}
              onChange={change}
            />
          </div>

          <div>
            <label>Permit expiry date</label>
            <input
              name="permitExpiry"
              type="date"
              value={form.permitExpiry}
              onChange={change}
            />
          </div>

          {/* ACTION BUTTONS */}

          <button
            type="submit"
            className="dp-primary dp-full"
            disabled={saving}
          >
            {saving ? "Saving Changes..." : "Save Changes"}
          </button>

          <Link
            to="/driver/dashboard"
            className="dp-secondary dp-full"
            style={{
              textAlign: "center",
              textDecoration: "none"
            }}
          >
            Cancel
          </Link>

        </form>

      </section>

    </main>
  );
}