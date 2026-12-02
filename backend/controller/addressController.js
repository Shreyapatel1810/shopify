import mongoose from "mongoose";
import Address from "../models/Address.js";

const MAX_ADDRESSES = 10;

const isId = (id) => mongoose.Types.ObjectId.isValid(id);

const clean = (b = {}) => {
  const data = {
    label: b.label?.trim().slice(0, 20) || "Home",
    fullName: b.fullName?.trim(),
    phone: b.phone?.trim(),
    line1: b.line1?.trim(),
    line2: b.line2?.trim() || "",
    city: b.city?.trim(),
    state: b.state?.trim(),
    pincode: b.pincode?.trim(),
  };

  if (!data.fullName) return { error: "Please enter the full name" };
  if (!/^[6-9]\d{9}$/.test(data.phone || "")) return { error: "Enter a valid 10-digit phone number" };
  if (!data.line1) return { error: "Please enter the address" };
  if (!data.city) return { error: "Please enter the city" };
  if (!data.state) return { error: "Please enter the state" };
  if (!/^\d{6}$/.test(data.pincode || "")) return { error: "Enter a valid 6-digit pincode" };

  return { data };
};

const makeDefault = async (userId, addressId) => {
  await Address.updateMany({ user: userId, _id: { $ne: addressId } }, { isDefault: false });
};

export const getAddresses = async (req, res) => {
  try {
    const addresses = await Address.find({ user: req.userId }).sort({
      isDefault: -1,
      createdAt: -1,
    });
    res.json({ success: true, addresses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
export const addAddress = async (req, res) => {
  try {
    const { data, error } = clean(req.body);
    if (error) return res.status(400).json({ success: false, message: error });

    const count = await Address.countDocuments({ user: req.userId });
    if (count >= MAX_ADDRESSES) {
      return res.status(400).json({
        success: false,
        message: `You can save up to ${MAX_ADDRESSES} addresses`,
      });
    }

    const isDefault = count === 0 || req.body.isDefault === true;

    const address = await Address.create({ ...data, user: req.userId, isDefault });
    if (isDefault) await makeDefault(req.userId, address._id);

    res.status(201).json({ success: true, message: "Address saved", address });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateAddress = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid address" });
    }
    const { data, error } = clean(req.body);
    if (error) return res.status(400).json({ success: false, message: error });

    const address = await Address.findOne({ _id: req.params.id, user: req.userId });
    if (!address) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    Object.assign(address, data);
    if (req.body.isDefault === true) address.isDefault = true;
    await address.save();

    if (address.isDefault) await makeDefault(req.userId, address._id);

    res.json({ success: true, message: "Address updated", address });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const setDefaultAddress = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid address" });
    }
    const address = await Address.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { isDefault: true },
      { new: true }
    );
    if (!address) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }
    await makeDefault(req.userId, address._id);

    res.json({ success: true, message: "Default address updated", address });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteAddress = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid address" });
    }
    const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!address) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    if (address.isDefault) {
      const next = await Address.findOne({ user: req.userId }).sort({ createdAt: -1 });
      if (next) {
        next.isDefault = true;
        await next.save();
      }
    }
    res.json({ success: true, message: "Address deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};