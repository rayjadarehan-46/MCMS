import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { z } from "zod";

import User from "../models/User.js";
import Session from "../models/Session.js";
import PasswordResetOtp from "../models/PasswordResetOtp.js";


const resetSchema = z.object({
    email: z.string().trim().email().max(254),
    otp: z.string().regex(/^\d{4}$/),
    newPassword: z.string().min(8).max(72),
});

const OTP_DURATION = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function hashOtp(userId, otp) {
    return crypto
        .createHmac("sha256", process.env.OTP_SECRET)
        .update(`${userId}:${otp}`)
        .digest("hex");
}

function generateOtp() {
    return crypto.randomInt(1000, 10000).toString();
}

async function createOtp(user, createdBy) {
    const otp = generateOtp();

    await PasswordResetOtp.deleteMany({
        userId: user._id,
    });

    await PasswordResetOtp.create({
        userId: user._id,
        otpHash: hashOtp(user._id, otp),
        expiresAt: new Date(Date.now() + OTP_DURATION),
        attempts: 0,
        createdBy,
    });

    return otp;
}

// OWNER: Generate recovery OTP for a customer
export async function ownerGeneratePasswordResetOtp(
    req,
    res,
    next
) {
    try {
        const { customerId } = req.params;

        const customer = await User.findOne({
            _id: customerId,
            messId: req.user.messId._id,
            role: "CUSTOMER",
        });

        if (!customer) {
            return res.status(404).json({
                message: "Customer not found in your mess.",
            });
        }

        const otp = await createOtp(customer, "OWNER");

        return res.status(200).json({
            message: "Recovery OTP generated successfully.",
            customer: {
                id: customer._id,
                fullName: customer.fullName,
                email: customer.email,
            },
            otp,
            expiresInSeconds: 600,
        });
    } catch (error) {
        next(error);
    }
}

// CUSTOMER: Verify OTP and set new password
export async function resetPassword(req, res, next) {
    try {
        const result = resetSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                message:
                    "Invalid details. OTP must be 4 digits and password must be at least 8 characters.",
            });
        }

        const { email, otp, newPassword } = result.data;

        const user = await User.findOne({
            email: email.toLowerCase(),
            role: "CUSTOMER",
        });

        if (!user) {
            return res.status(400).json({
                message: "Invalid email or recovery code.",
            });
        }

        const resetRecord = await PasswordResetOtp.findOne({
            userId: user._id,
            usedAt: null,
        });

        if (!resetRecord) {
            return res.status(400).json({
                message: "Recovery code is invalid or expired.",
            });
        }

        if (resetRecord.expiresAt <= new Date()) {
            await PasswordResetOtp.deleteOne({
                _id: resetRecord._id,
            });

            return res.status(400).json({
                message: "Recovery code has expired.",
            });
        }

        if (resetRecord.attempts >= MAX_ATTEMPTS) {
            await PasswordResetOtp.deleteOne({
                _id: resetRecord._id,
            });

            return res.status(429).json({
                message: "Too many incorrect attempts. Request a new OTP.",
            });
        }

        const expectedHash = hashOtp(user._id, otp);

        const otpMatches = crypto.timingSafeEqual(
            Buffer.from(resetRecord.otpHash, "hex"),
            Buffer.from(expectedHash, "hex")
        );

        if (!otpMatches) {
            resetRecord.attempts += 1;
            await resetRecord.save();

            return res.status(400).json({
                message: "Incorrect recovery code.",
                remainingAttempts:
                    MAX_ATTEMPTS - resetRecord.attempts,
            });
        }

        const passwordHash = await bcrypt.hash(newPassword, 12);

        user.passwordHash = passwordHash;
        await user.save();

        await PasswordResetOtp.deleteMany({
            userId: user._id,
        });

        await Session.updateMany(
            {
                userId: user._id,
                revokedAt: null,
            },
            {
                $set: {
                    revokedAt: new Date(),
                },
            }
        );

        return res.status(200).json({
            message:
                "Password reset successful. Please log in with your new password.",
        });
    } catch (error) {
        next(error);
    }
}