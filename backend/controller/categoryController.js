
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import slugify from "slugify";
import fs from "fs";
import path from "path";
import { v2 as cloudinary } from "cloudinary";

const makeSlug = (name) =>
  slugify(name, { lower: true, strict: true });


const deleteImageFile = async (image) => {
  if (!image) return;
  const images = Array.isArray(image) ? image : [image];

  for (const img of images) {
    if (typeof img !== "string") continue;

    try {
      if (img.startsWith("http")) {
        // https://res.cloudinary.com/<cloud>/image/upload/v123/shopify/abc.jpg -> shopify/abc
        const m = img.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i);
        if (m && img.includes("res.cloudinary.com")) {
          cloudinary.config({
            cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
            api_key: process.env.CLOUDINARY_API_KEY,
            api_secret: process.env.CLOUDINARY_API_SECRET,
          });
          await cloudinary.uploader.destroy(m[1]);
        }
      } else {
        const imagePath = path.join(process.cwd(), "uploads", path.basename(img));
        if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
      }
    } catch (e) {
      console.error("delete image error:", e.message);
    }
  }
};

// SEED DEFAULT CATEGORIES
export const seedCategories = async () => {
  const count = await Category.countDocuments();

  if (count > 0) return;

  await Category.insertMany([
    {
      name: "Men",
      slug: "men",
      image: "default-men.jpg",
    },
    {
      name: "Women",
      slug: "women",
      image: "default-women.jpg",
    },
    {
      name: "Kid",
      slug: "kid",
      image: "default-kid.jpg",
    },
  ]);

  console.log("Default categories created");
};

// GET ALL CATEGORIES
export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ createdAt: 1 });

    res.json({
      success: true,
      categories,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// CREATE CATEGORY
export const createCategory = async (req, res) => {
  try {
    const name = req.body.name?.trim();

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Category image is required",
      });
    }

    const slug = makeSlug(name);

    if (!slug) {
      deleteImageFile(`/uploads/${req.file.filename}`);

      return res.status(400).json({
        success: false,
        message: "Enter a valid category name",
      });
    }

    const existing = await Category.findOne({ slug });

    if (existing) {
      deleteImageFile(`/uploads/${req.file.filename}`);

      return res.status(400).json({
        success: false,
        message: "Category already exists",
      });
    }

    const category = await Category.create({
      name,
      slug,
      image: `/uploads/${req.file.filename}`,
    });

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      category,
    });
  } catch (error) {
    if (req.file) {
      deleteImageFile(`/uploads/${req.file.filename}`);
    }

    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// UPDATE CATEGORY
export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const name = req.body.name?.trim();

    if (!name) {
      if (req.file) {
        deleteImageFile(`/uploads/${req.file.filename}`);
      }

      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    const category = await Category.findById(id);

    if (!category) {
      if (req.file) {
        deleteImageFile(`/uploads/${req.file.filename}`);
      }

      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const slug = makeSlug(name);

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid category name",
      });
    }

    const existing = await Category.findOne({
      slug,
      _id: { $ne: id },
    });

    if (existing) {
      if (req.file) {
        deleteImageFile(`/uploads/${req.file.filename}`);
      }

      return res.status(400).json({
        success: false,
        message: "A category with this name already exists",
      });
    }

    const oldImage = category.image;

    category.name = name;
    category.slug = slug;

    if (req.file) {
      category.image = `/uploads/${req.file.filename}`;
    }

    await category.save();

    // Delete old image only after successful database update
    if (req.file && oldImage) {
      deleteImageFile(oldImage);
    }

    res.json({
      success: true,
      message: "Category updated successfully",
      category,
    });
  } catch (error) {
    if (req.file) {
      deleteImageFile(`/uploads/${req.file.filename}`);
    }

    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// DELETE CATEGORY
export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const used = await Product.countDocuments({
      category: category.slug,
    });

    if (used > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete: ${used} product(s) use this category`,
      });
    }

    await Category.softDeleteById(req.params.id);

    res.json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
