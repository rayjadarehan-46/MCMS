
import mongoose from "mongoose";

import User from "../models/User.js";
import RefillCode from "../models/RefillCode.js";
import CouponTransaction from "../models/CouponTransaction.js";

import { hashToken } from "../utils/hashToken.js";

export async function redeemRefillCode(req, res, next) {
  let mongoSession;

  try {
    if (req.user.role !== "CUSTOMER") {
      return res.status(403).json({
        message: "Only customers can redeem refill codes.",
      });
    }

    const code =
      typeof req.body?.code === "string"
        ? req.body.code.trim().toUpperCase()
        : "";

    if (!code || code.length > 40) {
      return res.status(400).json({
        message: "Please provide a valid refill code.",
      });
    }

    const codeHash = hashToken(code);
    const now = new Date();

    mongoSession = await mongoose.startSession();

    let result;

    await mongoSession.withTransaction(async () => {
      // 1. Atomically claim the refill code.
      const refillCode = await RefillCode.findOneAndUpdate(
        {
          codeHash,
          messId: req.user.messId._id,
          usedAt: null,
          $or: [
            { expiresAt: null },
            { expiresAt: { $gt: now } },
          ],
        },
        {
          $set: {
            usedAt: now,
            usedByUserId: req.user._id,
          },
        },
        {
         returnDocument: "after",
          session: mongoSession,
        }
      );

      if (!refillCode) {
        const error = new Error(
          "Invalid, expired, or already-used refill code."
        );
        error.status = 400;
        throw error;
      }

      // 2. Increase the customer's coupon balance.
      const updatedUser = await User.findOneAndUpdate(
        {
          _id: req.user._id,
          messId: req.user.messId._id,
        },
        {
          $inc: {
            couponBalance: refillCode.couponAmount,
          },
        },
        {
         returnDocument: "after",
          session: mongoSession,
          runValidators: true,
        }
      );

      if (!updatedUser) {
        throw new Error("Customer account could not be updated.");
      }

      // 3. Record the refill transaction.
      await CouponTransaction.create(
        [
          {
            type: "REFILL",
            amount: refillCode.couponAmount,
            balanceAfter: updatedUser.couponBalance,
            userId: req.user._id,
            messId: req.user.messId._id,
            refillCodeId: refillCode._id,
          },
        ],
        {
          session: mongoSession,
        }
      );

      result = {
        addedCoupons: refillCode.couponAmount,
        newBalance: updatedUser.couponBalance,
      };
    });

    return res.status(200).json({
      message: "Refill successful.",
      ...result,
    });

  } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({
        message: error.message,
      });
    }

    next(error);

  } finally {
    if (mongoSession) {
      await mongoSession.endSession();
    }
  }
}
