
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import API_URL from "../utils/api";
import "../style/Address.css";

const LABELS = ["Home", "Work", "Other"];

const blank = {
  label: "Home",
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
  isDefault: false,
};

export default function AddressModal({ open, address, onClose, onSaved }) {
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (address) {
      setForm({ ...blank, ...address });
    } else {
      let name = "";

      try {
        name =
          JSON.parse(localStorage.getItem("currentUser") || "null")?.name ||
          "";
      } catch {
        name = "";
      }

      setForm({ ...blank, fullName: name });
    }
  }, [open, address]);

  useEffect(() => {
    if (!open) return;

    const onKey = (e) => {
      if (e.key === "Escape" && !saving) onClose();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, saving]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;

    let nextValue = type === "checkbox" ? checked : value;

    if (name === "phone") nextValue = nextValue.replace(/\D/g, "").slice(0, 10);
    if (name === "pincode") nextValue = nextValue.replace(/\D/g, "").slice(0, 6);

    setForm((prev) => ({
      ...prev,
      [name]: nextValue,
    }));
  };

  const validate = () => {
    if (!form.fullName.trim()) return "Please enter the full name";
    if (!/^[6-9]\d{9}$/.test(form.phone))
      return "Enter a valid 10-digit phone number";
    if (!form.line1.trim()) return "Please enter the address";
    if (!form.city.trim()) return "Please enter the city";
    if (!form.state.trim()) return "Please enter the state";
    if (!/^\d{6}$/.test(form.pincode))
      return "Enter a valid 6-digit pincode";

    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const problem = validate();
    if (problem) return toast.error(problem);

    setSaving(true);

    try {
      const res = await fetch(
        `${API_URL}/addresses${address ? `/${address._id}` : ""}`,
        {
          method: address ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify(form),
        }
      );

      const data = await res.json();

      if (!res.ok || !data.success) {
        toast.error(data.message || "Could not save the address");
        return;
      }

      toast.success(data.message || "Address saved");
      onSaved(data.address);
    } catch {
      toast.error("Server connection failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="addr-overlay"
      onClick={() => !saving && onClose()}
    >
      <form
        className="addr-modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="addr-modal-header">
          <div>
            <span className="addr-eyebrow">YOUR DETAILS</span>
            <h2>{address ? "Edit address" : "Add new address"}</h2>
            <p>Enter your delivery information below.</p>
          </div>

          <button
            type="button"
            className="addr-close"
            aria-label="Close"
            onClick={onClose}
            disabled={saving}
          >
            ×
          </button>
        </div>

        <div className="addr-section">
          <label className="addr-section-title">Save address as</label>

          <div className="addr-labels">
            {LABELS.map((label) => (
              <button
                key={label}
                type="button"
                className={`addr-chip ${
                  form.label === label ? "active" : ""
                }`}
                onClick={() =>
                  setForm((prev) => ({ ...prev, label }))
                }
              >
                {label === "Home" && "⌂"}
                {label === "Work" && "▣"}
                {label === "Other" && "⌖"}
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="addr-section">
          <label className="addr-section-title">Contact information</label>

          <div className="addr-field">
            <label htmlFor="addr-fullName">Full name</label>
            <input
              id="addr-fullName"
              name="fullName"
              placeholder="Enter your full name"
              value={form.fullName}
              onChange={handleChange}
              autoComplete="name"
            />
          </div>

          <div className="addr-field">
            <label htmlFor="addr-phone">Phone number</label>
            <input
              id="addr-phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile number"
              value={form.phone}
              onChange={handleChange}
              autoComplete="tel"
            />
          </div>
        </div>

        <div className="addr-section">
          <label className="addr-section-title">Delivery address</label>

          <div className="addr-field">
            <label htmlFor="addr-line1">Address line 1</label>
            <input
              id="addr-line1"
              name="line1"
              placeholder="House no., building, street"
              value={form.line1}
              onChange={handleChange}
              autoComplete="address-line1"
            />
          </div>

          <div className="addr-field">
            <label htmlFor="addr-line2">
              Address line 2 <span>(Optional)</span>
            </label>
            <input
              id="addr-line2"
              name="line2"
              placeholder="Landmark, area, apartment"
              value={form.line2}
              onChange={handleChange}
              autoComplete="address-line2"
            />
          </div>

          <div className="addr-row">
            <div className="addr-field">
              <label htmlFor="addr-city">City</label>
              <input
                id="addr-city"
                name="city"
                placeholder="City"
                value={form.city}
                onChange={handleChange}
                autoComplete="address-level2"
              />
            </div>

            <div className="addr-field">
              <label htmlFor="addr-state">State</label>
              <input
                id="addr-state"
                name="state"
                placeholder="State"
                value={form.state}
                onChange={handleChange}
                autoComplete="address-level1"
              />
            </div>
          </div>

          <div className="addr-field">
            <label htmlFor="addr-pincode">Pincode</label>
            <input
              id="addr-pincode"
              name="pincode"
              inputMode="numeric"
              maxLength={6}
              placeholder="6-digit pincode"
              value={form.pincode}
              onChange={handleChange}
              autoComplete="postal-code"
            />
          </div>
        </div>

        <label className="addr-default">
          <input
            type="checkbox"
            name="isDefault"
            checked={!!form.isDefault}
            onChange={handleChange}
          />
          <span>Make this my default delivery address</span>
        </label>

        <div className="addr-buttons">
          <button
            type="button"
            className="btn btn-dark"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving}
          >
            {saving ? "Saving..." : address ? "Update address" : "Save address"}
            {!saving && <span>→</span>}
          </button>
        </div>
      </form>
    </div>
  );
}
