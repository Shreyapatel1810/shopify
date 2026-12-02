import express from "express";
import {
  getBankForCustomer,
  getPaymentForAdmin,
  savePaymentForAdmin,
} from "../controller/settingsController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();


router.get("/payment", authMiddleware, getBankForCustomer);


router.get("/admin/payment", adminMiddleware, getPaymentForAdmin);
router.put("/admin/payment", adminMiddleware, savePaymentForAdmin);

export default router;