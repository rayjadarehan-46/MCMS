import crypto from "node:crypto";
import mongoose from "mongoose";

const couponTransactionSchema = new mongoose.Schema({
  transactionId: {
    type: String,
    required: true,
    unique: true,
    default: () => crypto.randomUUID(),
  },
  type: {
    type: String,
    enum: ["REFILL", "REDEMPTION"],
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  balanceAfter: {
    type: Number,
    required: true,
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
  idempotencyKey: {
    type: String,
    default: null,
  },
  refillCodeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "RefillCode",
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

couponTransactionSchema.index(
  { idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: "string" },
    },
  }
);

couponTransactionSchema.index(
  { refillCodeId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      refillCodeId: { $type: "objectId" },
    },
  }
);

couponTransactionSchema.index({ userId: 1, createdAt: -1 });
couponTransactionSchema.index({ messId: 1, createdAt: -1 });
couponTransactionSchema.index({ type: 1, createdAt: -1 });

export default mongoose.model(
  "CouponTransaction",
  couponTransactionSchema
);
