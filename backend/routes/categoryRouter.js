import express from "express";
import adminMiddleware from "../middleware/adminMiddleware.js"; 
import {
  getCategories, createCategory, updateCategory, deleteCategory,
} from "../controller/categoryController.js";
import upload from "../middleware/upload.js";

const router = express.Router();

router.get("/", getCategories); 
router.post("/", adminMiddleware, upload.single("image"), createCategory);
router.put("/:id", adminMiddleware, upload.single("image"), updateCategory);
router.delete("/:id", adminMiddleware, deleteCategory);

export default router;