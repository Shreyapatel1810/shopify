
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import slugify from "slugify";
import { v2 as cloudinary } from "cloudinary";

const makeSlug = (name) =>
  slugify(name, { lower: true, strict: true });

// Cloudinary configuration
const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
};

// Get Cloudinary public ID from image URL
const getPublicId = (image) => {
  if (!image || !image.includes("res.cloudinary.com")) {
    return null;
  }

  const match = image.match(
    /\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i
  );

  return match ? match[1] : null;
};

// Delete Cloudinary image
const deleteImageFile = async (image) => {
  if (!image || typeof image !== "string") return;

  try {
    const publicId = getPublicId(image);

    // Delete only Cloudinary images.
    // Legacy local images are left untouched.
    if (publicId) {
      configureCloudinary();
      await cloudinary.uploader.destroy(publicId);
    }
  } catch (error) {
    console.error("Delete image error:", error.message);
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
    const categories = await Category.find().sort({
      createdAt: 1,
    });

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
      if (req.file) await deleteImageFile(req.file.path);

      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    if (!req.file?.path) {
      return res.status(400).json({
        success: false,
        message: "Category image is required",
      });
    }

    const slug = makeSlug(name);

    if (!slug) {
      await deleteImageFile(req.file.path);

      return res.status(400).json({
        success: false,
        message: "Enter a valid category name",
      });
    }

    const existing = await Category.findOne({ slug });

    if (existing) {
      await deleteImageFile(req.file.path);

      return res.status(400).json({
        success: false,
        message: "Category already exists",
      });
    }

    const category = await Category.create({
      name,
      slug,
      image: req.file.path,
    });

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      category,
    });
  } catch (error) {
    if (req.file?.path) {
      await deleteImageFile(req.file.path);
    }

    console.error("createCategory error:", error);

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
      if (req.file?.path) {
        await deleteImageFile(req.file.path);
      }

      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    const category = await Category.findById(id);

    if (!category) {
      if (req.file?.path) {
        await deleteImageFile(req.file.path);
      }

      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const slug = makeSlug(name);

    if (!slug) {
      if (req.file?.path) {
        await deleteImageFile(req.file.path);
      }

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
      if (req.file?.path) {
        await deleteImageFile(req.file.path);
      }

      return res.status(400).json({
        success: false,
        message: "A category with this name already exists",
      });
    }

    const oldImage = category.image;

    category.name = name;
    category.slug = slug;

    // Save Cloudinary URL
    if (req.file?.path) {
      category.image = req.file.path;
    }

    await category.save();

    // Delete old image after successful database update
    if (req.file?.path && oldImage) {
      await deleteImageFile(oldImage);
    }

    res.json({
      success: true,
      message: "Category updated successfully",
      category,
    });
  } catch (error) {
    if (req.file?.path) {
      await deleteImageFile(req.file.path);
    }

    console.error("updateCategory error:", error);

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

    // Keep the image because this is a soft delete.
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
