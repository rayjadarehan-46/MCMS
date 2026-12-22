import { redeemRefillCode } from "../controllers/redeem.controller.js";
import { Router } from "express";
import { createRefillCode } from "../controllers/refill.controller.js";
import {
  requireAuth,
  requireOwner,
} from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", requireAuth, requireOwner, createRefillCode);
router.post("/redeem", requireAuth, redeemRefillCode);

export default router;
