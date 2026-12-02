import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },   

    bankTransferEnabled: { type: Boolean, default: false },
    accountName: { type: String, default: "", trim: true },
    bankName: { type: String, default: "", trim: true },
    accountNumber: { type: String, default: "", trim: true },
    ifsc: { type: String, default: "", trim: true, uppercase: true },
    branch: { type: String, default: "", trim: true },
    upiId: { type: String, default: "", trim: true },
    instructions: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

export default mongoose.model("Settings", settingsSchema);