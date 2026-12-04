
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import "../style/Address.css";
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
      const res = await fetch(`${API_URL}/addresses/${id}/default`, {
        method: "PUT",
        headers,
      });

      const data = await res.json();

      if (!data.success) {
        return toast.error(data.message || "Could not update");
      }

      toast.success("Default address updated");
      await reload();
    } catch {
      toast.error("Server connection failed");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this address?")) return;

    try {
      const res = await fetch(`${API_URL}/addresses/${id}`, {
        method: "DELETE",
        headers,
      });

      const data = await res.json();

      if (!data.success) {
        return toast.error(data.message || "Could not delete");
      }

      toast.success("Address deleted");
      await reload();
    } catch {
      toast.error("Server connection failed");
    }
  };

  return (
    <main className="my-addresses">
      <div className="my-addresses-inner">
        <header className="addresses-header">
          <div>
            <span className="addresses-eyebrow">YOUR ACCOUNT</span>
            <h1>My Addresses</h1>
            <p>Manage your saved delivery addresses.</p>
          </div>

          <button
            type="button"
            className="addresses-add-btn"
            onClick={() => setModal({ open: true, address: null })}
          >
            <span>+</span> Add new address
          </button>
        </header>

        <div className="addresses-divider" />

        <div className="addresses-section-heading">
          <h2>Saved addresses</h2>
          <span>{addresses.length} {addresses.length === 1 ? "ADDRESS" : "ADDRESSES"}</span>
        </div>

        {loading && (
          <div className="addresses-state">
            <p>Loading your addresses...</p>
          </div>
        )}

        {!loading && addresses.length === 0 && (
          <div className="addresses-empty">
            <div className="addresses-empty-icon">⌖</div>
            <h3>No saved addresses yet</h3>
            <p>Add your first delivery address to make checkout faster.</p>
            <button
              type="button"
              className="addresses-add-btn"
              onClick={() => setModal({ open: true, address: null })}
            >
              + Add your first address
            </button>
          </div>
        )}

        {!loading && addresses.length > 0 && (
          <div className="addr-grid">
            {addresses.map((a) => (
              <article key={a._id} className="addr-card addr-card-static">
                <div className="address-card-top">
                  <div className="address-type-icon">
                    {a.label === "Work" ? "▤" : "⌂"}
                  </div>

                  <div className="address-badges">
                    <span className="addr-tag">{a.label || "Other"}</span>
                    {a.isDefault && (
                      <span className="addr-tag addr-tag-default">
                        Default
                      </span>
                    )}
                  </div>
                </div>

                <div className="addr-body">
                  <strong className="address-recipient">{a.fullName}</strong>

                  <p>
                    {a.line1}
                    {a.line2 ? `, ${a.line2}` : ""}
                  </p>

                  <p>{a.city}, {a.state} - {a.pincode}</p>

                  <p className="address-phone">Phone: {a.phone}</p>
                </div>

                <div className="addr-actions">
                  <button
                    type="button"
                    className="addr-link"
                    onClick={() => setModal({ open: true, address: a })}
                  >
                    Edit
                  </button>

                  {!a.isDefault && (
                    <button
                      type="button"
                      className="addr-link"
                      onClick={() => makeDefault(a._id)}
                    >
                      Set as default
                    </button>
                  )}

                  <button
                    type="button"
                    className="addr-link addr-link-danger"
                    onClick={() => handleDelete(a._id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <AddressModal
        open={modal.open}
        address={modal.address}
        onClose={closeModal}
        onSaved={handleSaved}
      />
    </main>
  );
}
