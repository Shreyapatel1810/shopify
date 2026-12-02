import mongoose from "mongoose";
import softDelete from "../utils/softDelete.js";

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    image: { type: [String], required: true, default: [] },
  },
  { timestamps: true }
);

categorySchema.plugin(softDelete);


categorySchema.index(
  { slug: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

export default mongoose.model("Category", categorySchema);