import React, { useState } from "react";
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

const initial = {
  name: "",
  email: "",
  phone: "",
  password: "",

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

export default function DriverRegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const payload = {
        ...form,
        manufacturingYear: form.manufacturingYear
          ? Number(form.manufacturingYear)
          : undefined,
        patientCapacity: form.patientCapacity
          ? Number(form.patientCapacity)
          : undefined
      };

      const res = await fetch(`${API}/auth/register-driver`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      navigate("/driver/dashboard", {
        replace: true
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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

        <h1>Driver registration</h1>

        <p className="dp-subtitle">
          Submit your personal and ambulance details.
          Your account remains pending until an administrator verifies it.
        </p>

        {error && (
          <div className="dp-alert">
            {error}
          </div>
        )}

        <form className="dp-form-grid" onSubmit={submit}>

          {/* PERSONAL DETAILS */}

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
              name="email"
              type="email"
              value={form.email}
              onChange={change}
              required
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

          <div>
            <label>Password</label>
            <input
              name="password"
              type="password"
              minLength="8"
              maxLength="72"
              value={form.password}
              onChange={change}
              required
            />
          </div>

          {/* DRIVER DOCUMENTS */}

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
              type="text"
              placeholder="e.g. Force Traveller"
              value={form.ambulanceModel}
              onChange={change}
            />
          </div>

          <div>
            <label>Manufacturing year</label>
            <input
              name="manufacturingYear"
              type="number"
              min="1980"
              max={new Date().getFullYear()}
              placeholder="e.g. 2024"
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
              placeholder="Number of patients"
              value={form.patientCapacity}
              onChange={change}
            />
          </div>

          {/* AMBULANCE EQUIPMENT */}

          <div className="dp-full">
  <h3>Available Medical Equipment</h3>

  <p className="dp-subtitle">
    Select the equipment available in your ambulance.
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

          {/* DOCUMENT EXPIRY DATES */}

          <div className="dp-full">
            <h3>Vehicle Document Details</h3>

            <p className="dp-subtitle">
              Enter the expiry dates of your ambulance documents.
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

          {/* SUBMIT */}

          <button
            className="dp-primary dp-full"
            disabled={loading}
            type="submit"
          >
            {loading
              ? "Submitting..."
              : "Create driver account"}
          </button>

        </form>

        <p className="dp-footer">
          Already registered?{" "}
          <Link to="/driver/login">
            Driver log in
          </Link>
        </p>

      </section>
    </main>
  );
}