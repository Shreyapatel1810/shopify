import "dotenv/config";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const UPLOADS_DIR = path.join(process.cwd(), "uploads");

await mongoose.connect(process.env.ATLAS_URI);
const products = mongoose.connection.collection("products");

for (const product of await products.find({}).toArray()) {
  const images = Array.isArray(product.image) ? product.image : [product.image];
  const updated = [];

  for (const img of images) {
    if (!img || img.startsWith("https://res.cloudinary.com")) {
      updated.push(img);
      continue;
    }
    const file = path.join(UPLOADS_DIR, path.basename(img));
    if (!fs.existsSync(file)) {
      console.log("File nahi mili:", product.name, img);
      updated.push(img);
      continue;
    }
    const result = await cloudinary.uploader.upload(file, {
      folder: "products",
      public_id: path.parse(file).name,
      overwrite: true,
    });
    console.log("Uploaded:", product.name, "->", result.secure_url);
    updated.push(result.secure_url);
  }

  await products.updateOne({ _id: product._id }, { $set: { image: updated } });
}

console.log("Done");
await mongoose.disconnect();