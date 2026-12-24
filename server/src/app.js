import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import transactionRoutes from "./routes/transaction.routes.js";
import refillRoutes from "./routes/refill.routes.js";
import authRoutes from "./routes/auth.routes.js";
import mealRedemptionRoutes from "./routes/mealRedemption.routes.js";
import customerRoutes from "./routes/customer.routes.js";
import passwordResetRoutes from "./routes/passwordReset.routes.js";

const app = express();

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// Browser-origin protection
app.use((req, res, next) => {
  const origin = req.get("Origin");

  const isMutation = ["POST", "PUT", "PATCH", "DELETE"].includes(
    req.method
  );

  const allowedOrigin =
    process.env.CLIENT_URL || "http://localhost:5173";

  if (isMutation && origin && origin !== allowedOrigin) {
    return res.status(403).json({
      message: "Untrusted request origin.",
    });
  }

  next();
});

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Digital Mess API is running.",
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/refills", refillRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/meal-redemptions", mealRedemptionRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/password-reset", passwordResetRoutes);


// Central error handler
app.use((err, req, res, next) => {
  console.error(err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(500).json({
    message: "Internal server error.",
  });
});

export default app;
