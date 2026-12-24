
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import CouponTransaction from "../models/CouponTransaction.js";
import MealRedemption from "../models/MealRedemption.js";

export async function createMealRedemption(req, res, next) {
    let mongoSession;

    try {
        if (req.user.role !== "CUSTOMER") {
            return res.status(403).json({
                message: "Only customers can redeem meal coupons.",
            });
        }
        // Verify the customer's password before redemption.
        const { password } = req.body;

        if (typeof password !== "string" || !password) {
            return res.status(400).json({
                message: "Password is required to redeem a meal.",
            });
        }

        const customer = await User.findOne({
            _id: req.user._id,
            messId: req.user.messId._id,
        }).select("+passwordHash");

        if (!customer) {
            return res.status(404).json({
                message: "Customer account not found.",
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            customer.passwordHash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Incorrect password. Meal redemption cancelled.",
            });
        }

        // Validate idempotency key.
        const { idempotencyKey } = req.body;

        if (
            typeof idempotencyKey !== "string" ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idempotencyKey)
        ) {
            return res.status(400).json({
                message: "A valid UUID idempotency key is required.",
            });
        }

        // Check whether this request was already processed.
        const existingTransaction = await CouponTransaction.findOne({
            idempotencyKey,
            userId: req.user._id,
            messId: req.user.messId._id,
            type: "REDEMPTION",
        });

        if (existingTransaction) {
            const existingRedemption = await MealRedemption.findOne({
                transactionId: existingTransaction.transactionId,
                userId: req.user._id,
            });

            if (!existingRedemption) {
                return res.status(500).json({
                    message: "Previous redemption exists, but its confirmation was not found.",
                });
            }

            const isExpired = existingRedemption.expiresAt <= new Date();

            return res.status(200).json({
                message: "This redemption request was already processed.",
                redemption: {
                    redemptionId: existingRedemption.redemptionId,
                    transactionId: existingTransaction.transactionId,
                    customerName: req.user.fullName,
                    redeemedAt: existingRedemption.createdAt,
                    expiresAt: existingRedemption.expiresAt,
                    newBalance: existingTransaction.balanceAfter,
                    status: isExpired ? "EXPIRED" : existingRedemption.status,
                    isExpired,
                    remainingSeconds: isExpired
                        ? 0
                        : Math.ceil(
                            (existingRedemption.expiresAt - new Date()) / 1000
                        ),
                },
            });
        }


        mongoSession = await mongoose.startSession();

        let result;

        await mongoSession.withTransaction(async () => {
            // 1. Atomically deduct one coupon.
            const updatedUser = await User.findOneAndUpdate(
                {
                    _id: req.user._id,
                    messId: req.user.messId._id,
                    couponBalance: { $gte: 1 },
                },
                {
                    $inc: {
                        couponBalance: -1,
                    },
                },
                {
                    returnDocument: "after",
                    session: mongoSession,
                    runValidators: true,
                }
            );

            if (!updatedUser) {
                const error = new Error(
                    "Insufficient coupon balance."
                );
                error.status = 400;
                throw error;
            }

            // 2. Record the coupon deduction.
            const [transaction] = await CouponTransaction.create(
                [
                    {
                        type: "REDEMPTION",
                        amount: -1,
                        balanceAfter: updatedUser.couponBalance,
                        userId: req.user._id,
                        messId: req.user.messId._id,
                        idempotencyKey,
                    },
                ],
                {
                    session: mongoSession,
                }
            );

            // 3. Create a 5-minute live confirmation.
            const [redemption] = await MealRedemption.create(
                [
                    {
                        userId: req.user._id,
                        messId: req.user.messId._id,
                        transactionId: transaction.transactionId,
                        status: "PENDING",
                        expiresAt: new Date(
                            Date.now() + 5 * 60 * 1000
                        ),
                    },
                ],
                {
                    session: mongoSession,
                }
            );

            result = {
                redemptionId: redemption.redemptionId,
                transactionId: transaction.transactionId,
                customerName: updatedUser.fullName,
                redeemedAt: redemption.createdAt,
                expiresAt: redemption.expiresAt,
                newBalance: updatedUser.couponBalance,
                status: redemption.status,
            };
        });

        return res.status(201).json({
            message: "Meal coupon redeemed. Show this confirmation to the mess owner.",
            redemption: result,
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

export async function getMealRedemption(req, res, next) {
    try {
        if (req.user.role !== "CUSTOMER") {
            return res.status(403).json({
                message: "Only customers can view meal redemptions.",
            });
        }

        const redemption = await MealRedemption.findOne({
            redemptionId: req.params.id,
            userId: req.user._id,
            messId: req.user.messId._id,
        })
            .populate("userId", "fullName")
            .lean();

        if (!redemption) {
            return res.status(404).json({
                message: "Meal redemption not found.",
            });
        }

        const now = new Date();
        const isExpired = redemption.expiresAt <= now;

        return res.status(200).json({
            redemption: {
                redemptionId: redemption.redemptionId,
                transactionId: redemption.transactionId,
                customerName: redemption.userId.fullName,
                redeemedAt: redemption.createdAt,
                expiresAt: redemption.expiresAt,
                status: isExpired ? "EXPIRED" : redemption.status,
                isExpired,
                remainingSeconds: isExpired
                    ? 0
                    : Math.max(
                        0,
                        Math.floor(
                            (redemption.expiresAt.getTime() - now.getTime()) / 1000
                        )
                    ),
            },
        });
    } catch (error) {
        next(error);
    }
}
export async function verifyMealRedemption(req, res, next) {
    try {
        if (req.user.role !== "OWNER") {
            return res.status(403).json({
                message: "Only mess owners can verify meal redemptions.",
            });
        }

        const redemptionId = req.params.id;
        const messId = req.user.messId._id;
        const now = new Date();

        // 1. Find the redemption belonging to this mess.
        const redemption = await MealRedemption.findOne({
            redemptionId,
            messId,
        }).populate("userId", "fullName email");

        if (!redemption) {
            return res.status(404).json({
                message: "Redemption not found for this mess.",
            });
        }

        // 2. Check whether it has already been verified.
        if (redemption.status === "VERIFIED") {
            return res.status(409).json({
                message: "This redemption has already been verified.",
            });
        }

        // 3. Mark expired redemptions.
        if (redemption.expiresAt <= now) {
            await MealRedemption.updateOne(
                {
                    _id: redemption._id,
                    status: "PENDING",
                },
                {
                    $set: {
                        status: "EXPIRED",
                    },
                }
            );

            return res.status(410).json({
                message: "This redemption confirmation has expired.",
            });
        }

        // 4. Atomically verify it.
        const verifiedRedemption =
            await MealRedemption.findOneAndUpdate(
                {
                    _id: redemption._id,
                    messId,
                    status: "PENDING",
                    expiresAt: { $gt: now },
                },
                {
                    $set: {
                        status: "VERIFIED",
                        verifiedAt: now,
                        verifiedByUserId: req.user._id,
                    },
                },
                {
                    returnDocument: "after",
                }
            );

        if (!verifiedRedemption) {
            return res.status(409).json({
                message: "Redemption is no longer valid or was already verified.",
            });
        }

        return res.status(200).json({
            message: "Meal redemption verified successfully.",
            redemption: {
                redemptionId: verifiedRedemption.redemptionId,
                customerName: redemption.userId.fullName,
                customerEmail: redemption.userId.email,
                transactionId: verifiedRedemption.transactionId,
                verifiedAt: verifiedRedemption.verifiedAt,
                status: verifiedRedemption.status,
            },
        });

    } catch (error) {
        next(error);
    }
}
