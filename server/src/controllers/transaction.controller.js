
import CouponTransaction from "../models/CouponTransaction.js";

export async function getMyTransactions(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    const filter = {
      userId: req.user._id,
      messId: req.user.messId._id,
    };

    const [transactions, total] = await Promise.all([
      CouponTransaction.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .select(
          "transactionId type amount balanceAfter createdAt"
        )
        .lean(),

      CouponTransaction.countDocuments(filter),
    ]);

    res.status(200).json({
      transactions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getMessTransactions(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    const filter = {
      messId: req.user.messId._id,
    };

    const [transactions, total] = await Promise.all([
      CouponTransaction.find(filter)
        .populate("userId", "fullName email")
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .select(
          "transactionId type amount balanceAfter userId createdAt"
        )
        .lean(),

      CouponTransaction.countDocuments(filter),
    ]);

    res.status(200).json({
      transactions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
}
