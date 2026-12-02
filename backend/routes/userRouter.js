import express from "express";
import authMiddleware from "../middleware/authMiddleware.js"; 
import { updateProfile, changePassword } from "../controller/userContoller.js";

const router = express.Router();

router.put("/profile", authMiddleware, updateProfile);
router.put("/change-password", authMiddleware, changePassword);

export default router;