import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import "./Checkout.css";
import API_URL from "../utils/api";
import useAddresses from "../utils/useAddresses";
import AddressModal from "./AddressModal";

export default function MyAddresses() {
  const navigate = useNavigate();
  const { addresses, loading, reload } = useAddresses();
  const [modal, setModal] = useState({ open: false, address: null });

  const token = localStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    if (!token) {
      toast.error("Please log in to see your addresses");
      navigate("/login");
    }
  }, [token, navigate]);

  const closeModal = () => setModal({ open: false, address: null });

  const handleSaved = async () => {
    await reload();
    closeModal();
  };

  const makeDefault = async (id) => {
    try {
      const res = await fetch(`${API_URL}/addresses/${id}/default`, { method: "PUT", headers });
      const data = await res.json();
      if (!data.success) return toast.error(data.message || "Could not update");
      toast.success("Default address updated");
      reload();
    } catch {
      toast.error("Server connection failed");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this address?")) return;
    try {
      const res = await fetch(`${API_URL}/addresses/${id}`, { method: "DELETE", headers });
      const data = await res.json();
      if (!data.success) return toast.error(data.message || "Could not delete");
      toast.success("Address deleted");
      reload();
    } catch {
      toast.error("Server connection failed");
    }
  };

  return (
    <div className="checkout container">
      <div className="addr-head">
        <h1>My Addresses ({addresses.length})</h1>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setModal({ open: true, address: null })}
        >
          + Add new address
        </button>
      </div>

      {loading && <p>Loading your addresses...</p>}

      {!loading && addresses.length === 0 && (
        <p className="addr-empty">You haven't saved any address yet.</p>
      )}

      <div className="addr-grid">
        {addresses.map((a) => (
          <div key={a._id} className="addr-card addr-card-static">
            <div className="addr-body">
              <div>
                <strong>{a.fullName}</strong>{" "}
                <span className="addr-tag">{a.label}</span>
                {a.isDefault && <span className="addr-tag addr-tag-default">Default</span>}
              </div>
              <p>
                {a.line1}
                {a.line2 ? `, ${a.line2}` : ""}
              </p>
              <p>{a.city}, {a.state} - {a.pincode}</p>
              <p>Phone: {a.phone}</p>

              <div className="addr-actions">
                <button type="button" className="addr-link" onClick={() => setModal({ open: true, address: a })}>
                  Edit
                </button>
                {!a.isDefault && (
                  <button type="button" className="addr-link" onClick={() => makeDefault(a._id)}>
                    Set as default
                  </button>
                )}
                <button type="button" className="addr-link addr-link-danger" onClick={() => handleDelete(a._id)}>
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <AddressModal
        open={modal.open}
        address={modal.address}
        onClose={closeModal}
        onSaved={handleSaved}
      />
    </div>
  );
}