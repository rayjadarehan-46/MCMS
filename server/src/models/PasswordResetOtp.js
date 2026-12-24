import mongoose from "mongoose";

const passwordResetOtpSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        otpHash: {
            type: String,
            required: true,
        },

        expiresAt: {
            type: Date,
            required: true,
        },

        attempts: {
            type: Number,
            default: 0,
        },

        usedAt: {
            type: Date,
            default: null,
        },

        createdBy: {
            type: String,
            enum: ["EMAIL", "OWNER"],
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

passwordResetOtpSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

export default mongoose.model(
    "PasswordResetOtp",
    passwordResetOtpSchema
);