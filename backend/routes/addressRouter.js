import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  getAddresses,
  addAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
} from "../controller/addressController.js";

const router = express.Router();

router.use(authMiddleware); 

router.get("/", getAddresses);
router.post("/", addAddress);
router.put("/:id/default", setDefaultAddress); 
router.put("/:id", updateAddress);
router.delete("/:id", deleteAddress);

export default router;