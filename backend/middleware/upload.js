import multer from "multer";
import { v2 as cloudinary } from "cloudinary";

const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB per image
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed"));
    }
    cb(null, true);
  },
});

const toCloud = (file) =>
  new Promise((resolve, reject) => {
    // configured here so .env is already loaded
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });

    cloudinary.uploader
      .upload_stream(
        {
          folder: "shopify",
          resource_type: "image",
          transformation: [{ width: 1200, crop: "limit" }, { quality: "auto", fetch_format: "auto" }],
        },
        (err, result) => (err ? reject(err) : resolve(result))
      )
      .end(file.buffer);
  });

// run multer, then send every file to Cloudinary
const wrap = (handler) => (req, res, next) => {
  handler(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    try {
      const files = req.files || (req.file ? [req.file] : []);
      for (const f of files) {
        const r = await toCloud(f);
        f.path = r.secure_url;     // full https URL
        f.publicId = r.public_id;
        f.buffer = undefined;
      }
      next();
    } catch (e) {
      console.error("cloudinary upload error:", e.message);
      res.status(500).json({ success: false, message: "Image upload failed. Please try again." });
    }
  });
};

const upload = {
  single: (field) => wrap(parser.single(field)),
  array: (field, max) => wrap(parser.array(field, max)),
};

export default upload;