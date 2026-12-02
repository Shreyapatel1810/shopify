import express from "express";
import adminMiddleware from "../middleware/adminMiddleware.js";
import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/upload.js";
import {
  getAllProducts,
  getProductById,
  getRelatedProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  addReview,
  deleteReview,
  canReview,
} from "../controller/productController.js";

const router = express.Router();

router.get("/", getAllProducts);
router.get("/:id", getProductById);
router.get("/:id/related", getRelatedProducts);

router.post("/", adminMiddleware, upload.array("images",5), createProduct);
router.put("/:id", adminMiddleware, upload.array("images",5), updateProduct);
router.delete("/:id", adminMiddleware, deleteProduct);

router.post("/:id/reviews",authMiddleware,addReview);
router.delete("/:id/reviews",authMiddleware,deleteReview);
router.get("/:id/can-review",authMiddleware,canReview);


export default router;