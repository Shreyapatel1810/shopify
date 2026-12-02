import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import API_URL from "../utils/api";
import '../style/Address.css';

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
        name = JSON.parse(localStorage.getItem("currentUser") || "null")?.name || "";
      } catch {

      }
      setForm({ ...blank, fullName: name });
    }
  }, [open, address]);


  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, type, checked } = e.target;
    let value = type === "checkbox" ? checked : e.target.value;
    if (name === "phone" || name === "pincode") value = value.replace(/\D/g, "");
    setForm((f) => ({ ...f, [name]: value }));
  };

  const validate = () => {
    if (!form.fullName.trim()) return "Please enter the full name";
    if (!/^[6-9]\d{9}$/.test(form.phone)) return "Enter a valid 10-digit phone number";
    if (!form.line1.trim()) return "Please enter the address";
    if (!form.city.trim()) return "Please enter the city";
    if (!form.state.trim()) return "Please enter the state";
    if (!/^\d{6}$/.test(form.pincode)) return "Enter a valid 6-digit pincode";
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

      if (!data.success) {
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
    <div className="addr-overlay" onClick={onClose}>
      <form
        className="addr-modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        noValidate
      >
        <button type="button" className="addr-close" aria-label="Close" onClick={onClose}>
          ×
        </button>
        <h2>{address ? "Edit address" : "Add new address"}</h2>

        <div className="addr-labels">
          {LABELS.map((l) => (
            <button
              key={l}
              type="button"
              className={`addr-chip ${form.label === l ? "active" : ""}`}
              onClick={() => setForm((f) => ({ ...f, label: l }))}
            >
              {l}
            </button>
          ))}
        </div>

        <input name="fullName" placeholder="Full name" value={form.fullName} onChange={handleChange} />
        <input name="phone" placeholder="Phone number (10 digits)" inputMode="numeric" maxLength={10} value={form.phone} onChange={handleChange} />
        <input name="line1" placeholder="Address line 1" value={form.line1} onChange={handleChange} />
        <input name="line2" placeholder="Address line 2 (optional)" value={form.line2} onChange={handleChange} />

        <div className="addr-row">
          <input name="city" placeholder="City" value={form.city} onChange={handleChange} />
          <input name="state" placeholder="State" value={form.state} onChange={handleChange} />
        </div>
        <input name="pincode" placeholder="Pincode (6 digits)" inputMode="numeric" maxLength={6} value={form.pincode} onChange={handleChange} />

        <label className="addr-default">
          <input type="checkbox" name="isDefault" checked={!!form.isDefault} onChange={handleChange} />
          <span>Make this my default address</span>
        </label>

        <div className="addr-buttons">
          <button type="button" className="btn btn-dark" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save address"}
          </button>
        </div>
      </form>
    </div>
  );
}