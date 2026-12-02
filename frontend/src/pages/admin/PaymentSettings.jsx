import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import API_URL, { authHeader } from "../../utils/api";
import "./PaymentSettings.css";

const EMPTY = {
  bankTransferEnabled: false,
  accountName: "",
  bankName: "",
  accountNumber: "",
  ifsc: "",
  branch: "",
  upiId: "",
  instructions: "",
};

const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const UPI_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

const REQUIRED = [
  ["accountName", "Account holder name"],
  ["bankName", "Bank name"],
  ["accountNumber", "Account number"],
  ["ifsc", "IFSC code"],
];

const groupDigits = (s) => String(s || "").replace(/(\d{4})(?=\d)/g, "$1 ");

const PaymentSettings = () => {
  const [form, setForm] = useState(EMPTY);
  const [saved, setSaved] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/settings/admin/payment`, { headers: authHeader() })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setForm({ ...EMPTY, ...d.settings });
          setSaved({ ...EMPTY, ...d.settings });
        } else {
          setLoadError(d.message || "Could not load settings");
        }
      })
      .catch(() => setLoadError("Server connection failed"))
      .finally(() => setLoading(false));
  }, []);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(saved), [form, saved]);

  const set = (key, clean) => (e) =>
    setForm((f) => ({ ...f, [key]: clean ? clean(e.target.value) : e.target.value }));

  const fieldErrors = {
    accountNumber:
      form.accountNumber && !/^\d{6,20}$/.test(form.accountNumber) ? "Enter 6 to 20 digits" : "",
    ifsc: form.ifsc && !IFSC_RE.test(form.ifsc) ? "Format: 4 letters, 0, then 6 characters (SBIN0001234)" : "",
    upiId: form.upiId && !UPI_RE.test(form.upiId) ? "Format: name@bank" : "",
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const firstError = Object.values(fieldErrors).find(Boolean);
    if (firstError) return toast.error(firstError);

    if (form.bankTransferEnabled) {
      const missing = REQUIRED.find(([key]) => !form[key].trim());
      if (missing) return toast.error(`${missing[1]} is required to turn on bank transfer`);
    }

    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/settings/admin/payment`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.message || "Could not save");
        return;
      }
      setForm({ ...EMPTY, ...data.settings });
      setSaved({ ...EMPTY, ...data.settings });
      toast.success(data.message || "Payment settings saved");
    } catch {
      toast.error("Server connection failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="admin-empty">Loading payment settings...</p>;
  if (loadError) return <p className="admin-empty">{loadError}</p>;

 
  const rows = [
    ["Account holder", form.accountName, true],
    ["Bank", form.bankName, true],
    ["Account number", groupDigits(form.accountNumber), true],
    ["IFSC", form.ifsc, true],
    ["Branch", form.branch, false],
    ["UPI ID", form.upiId, false],
  ].filter(([, value, required]) => value || required);

  return (
    <form className="ps" onSubmit={handleSave} noValidate>
      <div className="ps-grid">
        <div className="ps-main">
          {/* on / off */}
          <section className="ps-card">
            <div className="ps-switch-row">
              <div>
                <h2>
                  Bank transfer{" "}
                  <span className={`ps-state ${form.bankTransferEnabled ? "on" : ""}`}>
                    {form.bankTransferEnabled ? "On" : "Off"}
                  </span>
                </h2>
                <p>
                  Let customers pay by bank transfer or UPI and enter their transaction
                  reference. You confirm each payment in Orders.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={form.bankTransferEnabled}
                aria-label="Turn bank transfer on or off"
                className={`ps-switch ${form.bankTransferEnabled ? "on" : ""}`}
                onClick={() =>
                  setForm((f) => ({ ...f, bankTransferEnabled: !f.bankTransferEnabled }))
                }
              >
                <span />
              </button>
            </div>
          </section>

          {/* bank details */}
          <section className="ps-card">
            <div className="ps-card-head">
              <h2>Bank details</h2>
              <p>Customers see these at checkout when they choose bank transfer.</p>
            </div>

            <div className="ps-fields">
              <label className="ps-field ps-wide">
                <span>Account holder name</span>
                <input
                  value={form.accountName}
                  onChange={set("accountName")}
                  placeholder="e.g. Shopify Retail"
                  maxLength={80}
                />
              </label>

              <label className="ps-field">
                <span>Bank name</span>
                <input
                  value={form.bankName}
                  onChange={set("bankName")}
                  placeholder="e.g. State Bank of India"
                  maxLength={80}
                />
              </label>

              <label className="ps-field">
                <span>Branch (optional)</span>
                <input
                  value={form.branch}
                  onChange={set("branch")}
                  placeholder="e.g. Ahmedabad"
                  maxLength={80}
                />
              </label>

              <label className="ps-field">
                <span>Account number</span>
                <input
                  value={form.accountNumber}
                  onChange={set("accountNumber", (v) => v.replace(/\D/g, "").slice(0, 20))}
                  placeholder="Digits only"
                  inputMode="numeric"
                  className={fieldErrors.accountNumber ? "bad" : ""}
                />
                {fieldErrors.accountNumber && <em>{fieldErrors.accountNumber}</em>}
              </label>

              <label className="ps-field">
                <span>IFSC code</span>
                <input
                  value={form.ifsc}
                  onChange={set("ifsc", (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11))}
                  placeholder="e.g. SBIN0001234"
                  className={fieldErrors.ifsc ? "bad" : ""}
                />
                {fieldErrors.ifsc && <em>{fieldErrors.ifsc}</em>}
              </label>

              <label className="ps-field ps-wide">
                <span>UPI ID (optional)</span>
                <input
                  value={form.upiId}
                  onChange={set("upiId")}
                  placeholder="e.g. yourshop@sbi"
                  maxLength={80}
                  className={fieldErrors.upiId ? "bad" : ""}
                />
                {fieldErrors.upiId && <em>{fieldErrors.upiId}</em>}
              </label>

              <label className="ps-field ps-wide">
                <span>Instructions for customers (optional)</span>
                <textarea
                  value={form.instructions}
                  onChange={set("instructions")}
                  placeholder="e.g. Use your order number as the payment remark. Orders are confirmed within 24 hours."
                  rows={3}
                  maxLength={300}
                />
                <small>{form.instructions.length}/300</small>
              </label>
            </div>
          </section>

          {/* save bar */}
          <div className="ps-actions">
            <button type="submit" className="ps-save" disabled={!dirty || saving}>
              {saving ? "Saving..." : "Save changes"}
            </button>
            {dirty && !saving && (
              <button type="button" className="ps-discard" onClick={() => setForm(saved)}>
                Discard
              </button>
            )}
            <span className="ps-note">
              {dirty ? "You have unsaved changes" : "All changes saved"}
            </span>
          </div>
        </div>

        {/* live preview */}
        <aside className="ps-preview">
          <h3>What customers will see</h3>

          {!form.bankTransferEnabled ? (
            <div className="ps-off">
              Bank transfer is off. Customers will only see Cash on Delivery at checkout.
            </div>
          ) : (
            <div className="ps-bank">
              <div className="ps-bank-title">
                <span>🏦</span> Pay by bank transfer
              </div>

              <dl>
                {rows.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd className={value ? "" : "empty"}>{value || "Not set"}</dd>
                  </div>
                ))}
              </dl>

              {form.instructions && <p className="ps-bank-note">{form.instructions}</p>}

              <div className="ps-bank-ref">Transaction reference (UTR): customer enters it here</div>
            </div>
          )}
        </aside>
      </div>
    </form>
  );
};

export default PaymentSettings;