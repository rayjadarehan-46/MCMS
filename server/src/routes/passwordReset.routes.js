import express from "express";

import {
    resetPassword,
    ownerGeneratePasswordResetOtp,
} from "../controllers/passwordReset.controller.js";

import {
    requireAuth,
    requireOwner,
} from "../middleware/auth.middleware.js";

import { authLimiter } from "../middleware/rateLimit.middleware.js";

const router = express.Router();

// CUSTOMER: Verify owner-provided OTP and set new password
router.post("/reset", authLimiter, resetPassword);

// OWNER: Generate recovery OTP for a customer
router.post(
    "/owner/:customerId",
    requireAuth,
    requireOwner,
    ownerGeneratePasswordResetOtp
);

export default router;
