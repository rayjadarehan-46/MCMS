import User from "../models/User.js";

export async function getMessCustomers(req, res, next) {
    try {
        if (req.user.role !== "OWNER") {
            return res.status(403).json({
                message: "Only mess owners can view customers.",
            });
        }

        const messId = req.user.messId._id;

        const customers = await User.find({
            messId,
            role: "CUSTOMER",
        })
            .select("fullName email couponBalance createdAt")
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            count: customers.length,
            customers,
        });
    } catch (error) {
        next(error);
    }
}