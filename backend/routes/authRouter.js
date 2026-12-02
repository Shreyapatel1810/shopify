import express from 'express';
import { signup,login, adminLogin, verifyEmail, resendVerification,getAllUsers,forgotPassword,resetPassword,verifyResetCode  } from '../controller/authContoller.js';
import adminMiddleware from '../middleware/adminMiddleware.js';

const router = express.Router();

router.post("/signup", signup);
router.post("/login",login);
router.post("/verify-email", verifyEmail);
router.post("/resend-verification", resendVerification);
router.post("/admin/login",adminLogin);
router.get("/users", adminMiddleware, getAllUsers);
router.post("/forgot-password", forgotPassword);
router.post("/verify-reset-code", verifyResetCode);
router.post("/reset-password", resetPassword);


export default router;