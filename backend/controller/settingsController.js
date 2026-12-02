import Settings from "../models/Settings.js";

const KEY = "payment";
const FIELDS = [
  "accountName",
  "bankName",
  "accountNumber",
  "ifsc",
  "branch",
  "upiId",
  "instructions",
];

const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const UPI_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

const text = (v, max) => String(v ?? "").trim().slice(0, max);

const shape = (doc) => {
  const out = { bankTransferEnabled: Boolean(doc?.bankTransferEnabled) };
  FIELDS.forEach((f) => {
    out[f] = doc?.[f] || "";
  });
  return out;
};


export const loadPaymentSettings = async () =>
  shape(await Settings.findOne({ key: KEY }).lean());

export const getBankForCustomer = async (req, res) => {
  try {
    const s = await loadPaymentSettings();

    if (!s.bankTransferEnabled) {
      return res.json({ success: true, bankTransfer: { enabled: false } });
    }

    const { bankTransferEnabled, ...details } = s;
    res.json({ success: true, bankTransfer: { enabled: true, ...details } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const getPaymentForAdmin = async (req, res) => {
  try {
    res.json({ success: true, settings: await loadPaymentSettings() });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const savePaymentForAdmin = async (req, res) => {
  try {
    const b = req.body || {};

    const data = {
      bankTransferEnabled: Boolean(b.bankTransferEnabled),
      accountName: text(b.accountName, 80),
      bankName: text(b.bankName, 80),
      accountNumber: text(b.accountNumber, 24).replace(/\s+/g, ""),
      ifsc: text(b.ifsc, 11).toUpperCase(),
      branch: text(b.branch, 80),
      upiId: text(b.upiId, 80),
      instructions: text(b.instructions, 300),
    };

    if (data.accountNumber && !/^\d{6,20}$/.test(data.accountNumber)) {
      return res
        .status(400)
        .json({ success: false, message: "Account number must be 6 to 20 digits" });
    }
    if (data.ifsc && !IFSC_RE.test(data.ifsc)) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid IFSC code, for example SBIN0001234" });
    }
    if (data.upiId && !UPI_RE.test(data.upiId)) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid UPI ID, for example name@bank" });
    }

    if (data.bankTransferEnabled) {
      const needed = [
        ["accountName", "Account holder name"],
        ["bankName", "Bank name"],
        ["accountNumber", "Account number"],
        ["ifsc", "IFSC code"],
      ];
      for (const [key, label] of needed) {
        if (!data[key]) {
          return res.status(400).json({
            success: false,
            message: `${label} is required to turn on bank transfer`,
          });
        }
      }
    }

    const doc = await Settings.findOneAndUpdate(
      { key: KEY },
      { $set: data },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    ).lean();

    res.json({ success: true, message: "Payment settings saved", settings: shape(doc) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};