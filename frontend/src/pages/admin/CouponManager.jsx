
import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import API_URL, { authHeader } from "../../utils/api";
import ConfirmModal from "./ConfirmModal";
import "./ProductList.css";
import "./AdminTables.css";
import "./CouponManager.css";

const EMPTY = {
  code: "",
  type: "percent",
  value: "",
  minOrder: "",
  maxDiscount: "",
  usageLimit: "",
  perUserLimit: "",
  startsAt: "",
  expiresAt: "",
  description: "",
  active: true,
};

const fmt = (n) => Number(n || 0).toLocaleString("en-IN");

const shortDate = (iso) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const dayStart = (x) =>
  new Date(x.getFullYear(), x.getMonth(), x.getDate());

const daysFromToday = (d) =>
  Math.round((dayStart(d) - dayStart(new Date())) / 86400000);

const toInputDate = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const toBody = (c) => ({
  type: c.type,
  value: c.value,
  minOrder: c.minOrder,
  maxDiscount: c.maxDiscount,
  usageLimit: c.usageLimit,
  perUserLimit: c.perUserLimit,
  startsAt: c.startsAt,
  expiresAt: c.expiresAt,
  description: c.description,
  active: c.active,
});

const statusOf = (c) => {
  const now = new Date();

  if (!c.active) return { label: "Inactive", cls: "off" };
  if (c.expiresAt && new Date(c.expiresAt) < now)
    return { label: "Expired", cls: "bad" };
  if (c.startsAt && new Date(c.startsAt) > now)
    return { label: "Scheduled", cls: "info" };
  if (c.usageLimit > 0 && c.usedCount >= c.usageLimit)
    return { label: "Used up", cls: "warn" };

  return { label: "Active", cls: "ok" };
};

const validityInfo = (c) => {
  const now = new Date();
  const start = c.startsAt ? new Date(c.startsAt) : null;
  const end = c.expiresAt ? new Date(c.expiresAt) : null;

  let text;

  if (start && end)
    text = `${shortDate(c.startsAt)} → ${shortDate(c.expiresAt)}`;
  else if (start) text = `From ${shortDate(c.startsAt)}`;
  else if (end) text = `Until ${shortDate(c.expiresAt)}`;
  else text = "Always valid";

  let hint = "";
  let cls = "";

  if (start && start > now) {
    const d = daysFromToday(start);
    hint =
      d <= 0
        ? "Starts today"
        : d === 1
          ? "Starts tomorrow"
          : `Starts in ${d} days`;
    cls = "info";
  } else if (end) {
    if (end < now) {
      hint = "Expired";
      cls = "bad";
    } else {
      const d = daysFromToday(end);

      if (d === 0) {
        hint = "Ends today";
        cls = "warn";
      } else if (d <= 7) {
        hint = `Ends in ${d} ${d === 1 ? "day" : "days"}`;
        cls = "warn";
      }
    }
  }

  return { text, hint, cls };
};

const CouponManager = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [show, setShow] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const request = async (url, method, body) => {
    try {
      const res = await fetch(`${API_URL}${url}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...authHeader(),
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      const data = await res.json();

      if (!data.success) {
        toast.error(data.message || "Something went wrong");
        return null;
      }

      return data;
    } catch {
      toast.error("Server connection failed");
      return null;
    }
  };

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/coupons/admin`, {
        headers: authHeader(),
      });

      const data = await res.json();

      if (data.success) {
        setCoupons(data.coupons);
      } else {
        toast.error(data.message || "Could not load coupons");
      }
    } catch {
      toast.error("Server connection failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const closeModal = () => {
    setShow(false);
    setEditing(null);
    setForm(EMPTY);
  };

  useEffect(() => {
    if (!show) return;

    const onKey = (e) => {
      if (e.key === "Escape") closeModal();
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [show]);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setShow(true);
  };

  const openEdit = (c) => {
    setEditing(c);

    setForm({
      code: c.code,
      type: c.type,
      value: c.value,
      minOrder: c.minOrder || "",
      maxDiscount: c.maxDiscount || "",
      usageLimit: c.usageLimit || "",
      perUserLimit: c.perUserLimit || "",
      startsAt: toInputDate(c.startsAt),
      expiresAt: toInputDate(c.expiresAt),
      description: c.description || "",
      active: c.active,
    });

    setShow(true);
  };

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    const value = Number(form.value);

    if (!editing && !form.code.trim())
      return toast.error("Enter a code");

    if (!value || value <= 0)
      return toast.error("Discount value must be greater than 0");

    if (form.type === "percent" && value > 100)
      return toast.error("Percent cannot be more than 100");

    if (
      form.startsAt &&
      form.expiresAt &&
      form.startsAt > form.expiresAt
    ) {
      return toast.error(
        "Last date must be on or after the start date"
      );
    }

    const body = {
      type: form.type,
      value,
      minOrder: Number(form.minOrder || 0),
      maxDiscount:
        form.type === "percent"
          ? Number(form.maxDiscount || 0)
          : 0,
      usageLimit: Number(form.usageLimit || 0),
      perUserLimit: Number(form.perUserLimit || 0),

      startsAt: form.startsAt
        ? new Date(`${form.startsAt}T00:00:00`).toISOString()
        : null,

      expiresAt: form.expiresAt
        ? new Date(`${form.expiresAt}T23:59:59`).toISOString()
        : null,

      description: form.description.trim(),
      active: form.active,
    };

    if (!editing) body.code = form.code.trim();

    setSaving(true);

    const data = editing
      ? await request(
          `/coupons/admin/${editing._id}`,
          "PUT",
          body
        )
      : await request("/coupons/admin", "POST", body);

    setSaving(false);

    if (data) {
      toast.success(editing ? "Coupon updated" : "Coupon created");
      closeModal();
      load();
    }
  };

  const toggleActive = async (c) => {
    const data = await request(
      `/coupons/admin/${c._id}`,
      "PUT",
      {
        ...toBody(c),
        active: !c.active,
      }
    );

    if (data) {
      toast.success(
        c.active ? "Coupon turned off" : "Coupon turned on"
      );
      load();
    }
  };

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`${code} copied`);
    } catch {
      toast.error("Could not copy");
    }
  };

  const handleDelete = async (id) => {
    if (!id) return;

    try {
      if (await request(`/coupons/admin/${id}`, "DELETE")) {
        toast.success("Coupon deleted");
        load();
      }
    } finally {
      setDeleteId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return coupons;

    return coupons.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q)
    );
  }, [coupons, search]);

  const activeCount = coupons.filter(
    (c) => statusOf(c).cls === "ok"
  ).length;

  return (
    <>
      {/* Toolbar */}
      <div className="pl-toolbar cp-toolbar">
        <div className="pl-search">
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            aria-hidden="true"
          >
            <path
              d="M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM21 21l-4.3-4.3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>

          <input
            type="search"
            placeholder="Search code or description"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <p className="tb-summary">
          {coupons.length}{" "}
          {coupons.length === 1 ? "coupon" : "coupons"} ·{" "}
          {activeCount} active
        </p>

        <button
          type="button"
          className="admin-btn admin-btn-edit pl-add cp-add"
          onClick={openNew}
        >
          + Add coupon
        </button>
      </div>

      {/* Coupon table */}
      <div className="pl-card">
        <div className="admin-table-wrap pl-wrap">
          <table className="admin-table pl-table">
            <thead>
              <tr>
                <th>Coupon</th>
                <th>Discount</th>
                <th>Usage</th>
                <th>Valid</th>
                <th>Status</th>
                <th>On / off</th>
                <th className="pl-th-end">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((c) => {
                const st = statusOf(c);
                const val = validityInfo(c);

                const pct =
                  c.usageLimit > 0
                    ? Math.min(
                        100,
                        Math.round(
                          (c.usedCount / c.usageLimit) * 100
                        )
                      )
                    : 0;

                return (
                  <tr key={c._id}>
                    <td>
                      <div className="cp-code-cell">
                        <button
                          type="button"
                          className="cp-code"
                          title="Copy code"
                          onClick={() => copyCode(c.code)}
                        >
                          {c.code}

                          <svg
                            viewBox="0 0 24 24"
                            width="13"
                            height="13"
                            aria-hidden="true"
                          >
                            <path
                              d="M9 9h10v10H9zM5 15V5h10"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>

                        {c.description && (
                          <small>{c.description}</small>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="cp-stack">
                        <strong>
                          {c.type === "percent"
                            ? `${c.value}% off`
                            : `₹${fmt(c.value)} off`}
                        </strong>

                        <small>
                          {c.minOrder > 0
                            ? `Min ₹${fmt(c.minOrder)}`
                            : "No minimum"}

                          {c.type === "percent" &&
                          c.maxDiscount > 0
                            ? ` · up to ₹${fmt(c.maxDiscount)}`
                            : ""}
                        </small>
                      </div>
                    </td>

                    <td>
                      <div className="cp-usage">
                        <span>
                          <strong>{c.usedCount}</strong>
                          {c.usageLimit > 0
                            ? ` / ${c.usageLimit} used`
                            : " used · unlimited"}
                        </span>

                        {c.usageLimit > 0 && (
                          <div className="cp-bar">
                            <i
                              className={pct >= 100 ? "full" : ""}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="cp-stack">
                        <span className="od-muted">
                          {val.text}
                        </span>

                        {val.hint && (
                          <small
                            className={`cp-hint cp-hint-${val.cls}`}
                          >
                            {val.hint}
                          </small>
                        )}
                      </div>
                    </td>

                    <td>
                      <span
                        className={`cp-badge cp-badge-${st.cls}`}
                      >
                        {st.label}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={c.active}
                        aria-label={
                          c.active
                            ? `Turn off ${c.code}`
                            : `Turn on ${c.code}`
                        }
                        className={`cp-switch ${c.active ? "on" : ""}`}
                        onClick={() => toggleActive(c)}
                      >
                        <span />
                      </button>
                    </td>

                    <td>
                      <div className="pl-actions">
                        <button
                          type="button"
                          className="pl-icon-btn"
                          title="Edit"
                          aria-label={`Edit ${c.code}`}
                          onClick={() => openEdit(c)}
                        >
                          <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            aria-hidden="true"
                          >
                            <path
                              d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>

                        <button
                          type="button"
                          className="pl-icon-btn pl-icon-del"
                          title="Delete"
                          aria-label={`Delete ${c.code}`}
                          onClick={() => setDeleteId(c._id)}
                        >
                          <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            aria-hidden="true"
                          >
                            <path
                              d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {loading && (
            <p className="admin-empty">Loading coupons...</p>
          )}

          {!loading && coupons.length === 0 && (
            <p className="admin-empty">
              No coupons yet. Add your first one.
            </p>
          )}

          {!loading &&
            coupons.length > 0 &&
            filtered.length === 0 && (
              <p className="admin-empty">
                No coupons match your search.
              </p>
            )}
        </div>
      </div>

      {/* Add / Edit Coupon Modal */}
      {show && (
        <div
          className="modal-overlay cp-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="modal-box cp-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              aria-label="Close"
              onClick={closeModal}
            >
              ×
            </button>

            <h2>
              {editing ? `Edit ${editing.code}` : "Add coupon"}
            </h2>

            <form
              className="admin-form cp-form"
              onSubmit={handleSubmit}
              noValidate
            >
              <label>Code*</label>

              <input
                value={form.code}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    code: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="e.g. SAVE10"
                maxLength={20}
                disabled={!!editing}
                autoFocus={!editing}
              />

              {editing && (
                <small>
                  The code can't be changed after it is created.
                </small>
              )}

              <div className="row">
                <div>
                  <label>Type*</label>
                  <select
                    value={form.type}
                    onChange={set("type")}
                  >
                    <option value="percent">Percent (%)</option>
                    <option value="flat">Flat amount (₹)</option>
                  </select>
                </div>

                <div>
                  <label>
                    {form.type === "percent"
                      ? "Percent off*"
                      : "Amount off (₹)"}
                  </label>

                  <input
                    type="number"
                    min="0"
                    value={form.value}
                    onChange={set("value")}
                    placeholder={
                      form.type === "percent" ? "10" : "100"
                    }
                  />
                </div>
              </div>

              <div className="row">
                <div>
                  <label>Minimum order (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.minOrder}
                    onChange={set("minOrder")}
                    placeholder="0 = none"
                  />
                </div>

                {form.type === "percent" && (
                  <div>
                    <label>Max discount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={form.maxDiscount}
                      onChange={set("maxDiscount")}
                      placeholder="0 = no cap"
                    />
                  </div>
                )}
              </div>

              <div className="row">
                <div>
                  <label>Total uses</label>
                  <input
                    type="number"
                    min="0"
                    value={form.usageLimit}
                    onChange={set("usageLimit")}
                    placeholder="0 = unlimited"
                  />
                </div>

                <div>
                  <label>Uses per customer</label>
                  <input
                    type="number"
                    min="0"
                    value={form.perUserLimit}
                    onChange={set("perUserLimit")}
                    placeholder="0 = unlimited"
                  />
                </div>
              </div>

              <div className="row">
                <div>
                  <label>Start date</label>
                  <input
                    type="date"
                    value={form.startsAt}
                    onChange={set("startsAt")}
                    max={form.expiresAt || undefined}
                  />
                </div>

                <div>
                  <label>Last date</label>
                  <input
                    type="date"
                    value={form.expiresAt}
                    onChange={set("expiresAt")}
                    min={form.startsAt || undefined}
                  />
                </div>
              </div>

              <small>
                Works from the start of the first day to the end of
                the last day. Leave a date empty for no limit.
              </small>

              <label>Description (shown to the customer)</label>

              <input
                value={form.description}
                onChange={set("description")}
                placeholder="e.g. Festival offer"
                maxLength={80}
              />

              <label className="admin-check">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      active: e.target.checked,
                    }))
                  }
                />
                <span>Active</span>
              </label>

              <div className="admin-actions cp-form-actions">
                <button type="submit" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Save changes"
                      : "Create coupon"}
                </button>

                <button
                  type="button"
                  className="admin-form-cancel"
                  onClick={closeModal}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteId}
        title="Delete coupon?"
        message="Customers will no longer be able to use this code. Past orders keep their discount."
        onConfirm={() => handleDelete(deleteId)}
        onCancel={() => setDeleteId(null)}
      />
    </>
  );
};

export default CouponManager;
