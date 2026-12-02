import { useEffect } from "react";
import './admin.css'

const ConfirmModal = ({
  open,
  title = "Are you sure?",
  message = "This action cannot be undone.",
  confirmText = "Delete",
  loading = false,
  onConfirm,
  onCancel,
}) => {
  
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-box"
        style={{ maxWidth: 400 }}
        role="alertdialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ marginTop: 0 }}>{title}</h2>
        <p style={{ color: "#6b7280" }}>{message}</p>

        <div className="admin-actions" style={{ justifyContent: "flex-end", marginTop: 20 }}>
          <button
            type="button"
            className="admin-btn"
            style={{ background: "#6b7280" }}
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-del"
            onClick={onConfirm}
            disabled={loading}
            autoFocus
          >
            {loading ? "Deleting..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
