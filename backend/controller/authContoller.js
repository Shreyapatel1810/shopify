import crypto from 'crypto';
import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { sendEmail } from '../utils/sendEmail.js';
import Order from '../models/Order.js';

const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESET_MINUTES = 10;

const hashCode = (code) =>
    crypto.createHmac('sha256', process.env.JWT_SECRET).update(code).digest('hex');

const hashToken = (token) =>
    crypto.createHmac('sha256', process.env.JWT_SECRET).update(token).digest('hex');

const sendVerificationCode = async (user) => {
    const code = crypto.randomInt(100000, 1000000).toString();

    user.verifyCodeHash = hashCode(code);
    user.verifyCodeExpires = new Date(Date.now() + CODE_MINUTES * 60 * 1000);
    user.verifyAttempts = 0;
    await user.save();

    await sendEmail({
        to: user.email,
        subject: 'Your verification code',
        text: `Hi ${user.name}, your verification code is: ${code}\nIt expires in ${CODE_MINUTES} minutes.`,
        html: `
            <p>Hi ${user.name},</p>
            <p>Your verification code is:</p>
            <h2 style="letter-spacing:4px">${code}</h2>
            <p>It expires in ${CODE_MINUTES} minutes. If you didn't sign up, ignore this email.</p>
        `,
    });
};



export const signup = async(req,res)=>{
    try{
        const {name,email,password} = req.body;

        if(!name || !email || !password){
            return res.status(400).json({
                message:"All fields are reuired"
            });
        }
        const existingUser = await User.findOne({
            email: email.toLowerCase().trim()
        });
        if(existingUser){
            return res.status(400).json({
                message: existingUser.isVerified
                    ? "User already exist"
                    : "This email is registered but not verified. Please log in to get a new code.",
            });
        }
        const hashedPassword = await bcrypt.hash(password,10);

        const user = await User.create({
            name,
            email: email.toLowerCase().trim(),
            password: hashedPassword,
            isVerified: false,
        });

        try {
            await sendVerificationCode(user);
        } catch (mailError) {
            console.log("Verification code failed:", mailError.message);
            return res.status(201).json({
                message:"Account created, but the code could not be sent. Please use 'Resend code'.",
            });
        }

        res.status(201).json({
            message:"Signup successful. Enter the verification code to activate your account.",
            user:{
                id:user._id,
                name:user.name,
                email:user.email
            }
        })
    }catch(error){
        res.status(500).json({
            message:error.message
        })
    }
};



export const verifyEmail = async (req,res)=>{
    try{
        const email = req.body.email?.toLowerCase().trim();
        const code = String(req.body.code || "").trim();

        if(!email || !/^\d{6}$/.test(code)){
            return res.status(400).json({
                success:false,
                message:"Enter the 6-digit code"
            });
        }

        const user = await User.findOne({ email });
        if(!user){
            return res.status(400).json({
                success:false,
                message:"Invalid or expired code"
            });
        }

        if(user.isVerified){
            return res.json({
                success:true,
                message:"Email already verified. You can log in."
            });
        }

        if(!user.verifyCodeHash || !user.verifyCodeExpires || user.verifyCodeExpires < new Date()){
            return res.status(400).json({
                success:false,
                message:"This code has expired. Please request a new one."
            });
        }

        if(user.verifyAttempts >= MAX_ATTEMPTS){
            return res.status(429).json({
                success:false,
                message:"Too many wrong attempts. Please request a new code."
            });
        }

        const a = Buffer.from(hashCode(code));
        const b = Buffer.from(user.verifyCodeHash);
        const match = a.length === b.length && crypto.timingSafeEqual(a, b);

        if(!match){
            user.verifyAttempts += 1;
            await user.save();
            const left = MAX_ATTEMPTS - user.verifyAttempts;
            return res.status(400).json({
                success:false,
                message: left > 0
                    ? `Wrong code. ${left} attempt(s) left.`
                    : "Too many wrong attempts. Please request a new code."
            });
        }

        user.isVerified = true;
        user.verifyCodeHash = undefined;
        user.verifyCodeExpires = undefined;
        user.verifyAttempts = 0;
        await user.save();

        res.json({
            success:true,
            message:"Email verified. You can now log in."
        });
    }catch(error){
        res.status(500).json({
            success:false,
            message:error.message
        });
    }
};



export const resendVerification = async (req,res)=>{
    try{
        const email = req.body.email?.toLowerCase().trim();
        if(!email){
            return res.status(400).json({
                success:false,
                message:"Email is required"
            });
        }

        const user = await User.findOne({ email });

       
        if(user && !user.isVerified){
            await sendVerificationCode(user);
        }

        res.json({
            success:true,
            message:"If this email needs verification, a new code has been sent."
        });
    }catch(error){
        res.status(500).json({
            success:false,
            message:error.message
        });
    }
};



export const login = async(req,res)=>{
    try{
        const {email,password} = req.body;

        if(!email || !password){
            return res.status(400).json({
                message:"Field is required"
            });
        }

        const user = await User.findOne({
            email:email.toLowerCase().trim()
        });

        if(!user){
            return res.status(400).json({
                message:"Invalid email & password"
            }) 
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if(!isMatch){
            return res.status(400).json({
                message:"Invalid email & password"
            });
        }

        // block login until the email is verified
        if(!user.isVerified){
            return res.status(403).json({
                needsVerification:true,
                message:"Please verify your email before logging in."
            });
        }

        const token = jwt.sign(
            {id: user._id, role: user.role},
            process.env.JWT_SECRET,
            {expiresIn:"1d"}
        );

        res.status(200).json({
            message:"Login successful",
            token,
            user:{
                id: user._id,
                name: user.name,
                email: user.email
            }
        });
    }catch(error){
        res.status(500).json({
            message:error.message
        });
    }
}



export const adminLogin = async (req,res)=>{
    
        const {username,password}= req.body;

        if(!username || !password){
            return res.status(400).json({
                success:false,
                message:"username and password are required"
            })
        }

        if(username!==process.env.ADMIN_USERNAME ||
            password!==process.env.ADMIN_PASSWORD
        ){
        return res.status(401).json({
            success:false,
            message:"Invalid username and password"
        })

        }
        const token = jwt.sign({id:"admin",role: "admin"},process.env.JWT_SECRET,{
            expiresIn:"1d"
        })

        res.json({
            success:true,
            token,
            admin:{username}
        });
    }


    export const getAllUsers = async (req, res) => {
    try {
        const users = await User.find()
            .select("name email isVerified createdAt")   // never send password or code hashes
            .sort({ createdAt: -1 })
            .lean();

        // order count and total spent per user
        const stats = await Order.aggregate([
            { $match: { status: { $ne: "Cancelled" } } },
            { $group: { _id: "$user", orders: { $sum: 1 }, spent: { $sum: "$totalAmount" } } },
        ]);
        const byUser = new Map(stats.map((s) => [String(s._id), s]));

        const result = users.map((u) => ({
            ...u,
            orders: byUser.get(String(u._id))?.orders || 0,
            spent: byUser.get(String(u._id))?.spent || 0,
        }));

        res.json({ success: true, users: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};


export const forgotPassword = async (req, res) => {
    const generic = {
        success: true,
        message: "If an account exists for that email, a reset code has been sent.",
    };

    try {
        const email = String(req.body.email || "").toLowerCase().trim();
        if (!email) {
            return res.status(400).json({ success: false, message: "Enter your email" });
        }

        const user = await User.findOne({ email });
        if (!user || !user.isVerified) return res.json(generic);

        const code = crypto.randomInt(100000, 1000000).toString();
        user.resetCodeHash = hashCode(code);
        user.resetCodeExpires = new Date(Date.now() + RESET_MINUTES * 60 * 1000);
        user.resetAttempts = 0;
        await user.save();

        try {
            await sendEmail({
                to: user.email,
                subject: "Your password reset code",
                text: `Hi ${user.name}, your password reset code is: ${code}\nIt expires in ${RESET_MINUTES} minutes.`,
                html: `
                    <p>Hi ${user.name},</p>
                    <p>Your password reset code is:</p>
                    <h2 style="letter-spacing:4px">${code}</h2>
                    <p>It expires in ${RESET_MINUTES} minutes. If you didn't ask for this, ignore this email.</p>
                `,
            });
        } catch (mailError) {
            console.log("Reset email failed:", mailError.message);
            user.resetCodeHash = undefined;
            user.resetCodeExpires = undefined;
            await user.save();
            return res.status(500).json({
                success: false,
                message: "Could not send the email. Please try again later.",
            });
        }

        res.json(generic);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const resetPassword = async (req, res) => {
    try {
        const email = String(req.body.email || "").toLowerCase().trim();
        const code = String(req.body.code || "").trim();
        const password = String(req.body.password || "");

        if (!email || !/^\d{6}$/.test(code)) {
            return res.status(400).json({ success: false, message: "Enter the 6-digit code" });
        }
        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters",
            });
        }

        const user = await User.findOne({ email });

        if (!user || !user.resetCodeHash || !user.resetCodeExpires || user.resetCodeExpires < new Date()) {
            return res.status(400).json({
                success: false,
                message: "This code is invalid or has expired. Please request a new one.",
            });
        }

        if (user.resetAttempts >= MAX_ATTEMPTS) {
            return res.status(429).json({
                success: false,
                message: "Too many wrong attempts. Please request a new code.",
            });
        }

        const a = Buffer.from(hashCode(code));
        const b = Buffer.from(user.resetCodeHash);
        const match = a.length === b.length && crypto.timingSafeEqual(a, b);

        if (!match) {
            user.resetAttempts += 1;
            await user.save();
            const left = MAX_ATTEMPTS - user.resetAttempts;
            return res.status(400).json({
                success: false,
                message: left > 0
                    ? `Wrong code. ${left} attempt(s) left.`
                    : "Too many wrong attempts. Please request a new code.",
            });
        }

        user.password = await bcrypt.hash(password, 10);
        user.resetCodeHash = undefined;
        user.resetCodeExpires = undefined;
        user.resetAttempts = 0;
        await user.save();

        res.json({ success: true, message: "Password updated. You can log in now." });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const verifyResetCode = async (req, res) => {
    try {
        const email = String(req.body.email || "").toLowerCase().trim();
        const code = String(req.body.code || "").trim();

        if (!email || !/^\d{6}$/.test(code)) {
            return res.status(400).json({ success: false, message: "Enter the 6-digit code" });
        }

        const user = await User.findOne({ email });

        if (!user || !user.resetCodeHash || !user.resetCodeExpires || user.resetCodeExpires < new Date()) {
            return res.status(400).json({
                success: false,
                message: "This code is invalid or has expired. Please request a new one.",
            });
        }

        if (user.resetAttempts >= MAX_ATTEMPTS) {
            return res.status(429).json({
                success: false,
                message: "Too many wrong attempts. Please request a new code.",
            });
        }

        const a = Buffer.from(hashCode(code));
        const b = Buffer.from(user.resetCodeHash);
        const match = a.length === b.length && crypto.timingSafeEqual(a, b);

        if (!match) {
            user.resetAttempts += 1;
            await user.save();
            const left = MAX_ATTEMPTS - user.resetAttempts;
            return res.status(400).json({
                success: false,
                message: left > 0
                    ? `Wrong code. ${left} attempt(s) left.`
                    : "Too many wrong attempts. Please request a new code.",
            });
        }

        // code is correct; it stays valid so the final step can use it
        res.json({ success: true, message: "Code verified" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};