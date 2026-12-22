
import mongoose from "mongoose";
import crypto from "node:crypto";

const mealRedemptionSchema = new mongoose.Schema(
  {
    redemptionId: {
      type: String,
      required: true,
      unique: true,
      default: () => crypto.randomUUID(),
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    messId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Mess",
      required: true,
    },

    transactionId: {
      type: String,
      required: true,
      unique: true,
    },

    status: {
      type: String,
      enum: ["PENDING", "VERIFIED", "EXPIRED"],
      default: "PENDING",
      required: true,
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },

    verifiedByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  }
);

mealRedemptionSchema.index({ userId:  1, createdAt: -1 });
mealRedemptionSchema.index({ messId: 1, status: 1 });
mealRedemptionSchema.index({ expiresAt: 1, status: 1 });

export default mongoose.model(
  "MealRedemption",
  mealRedemptionSchema
);
