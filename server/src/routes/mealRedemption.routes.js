import { Router } from "express";

import {
  createMealRedemption,
  getMealRedemption,
} from "../controllers/mealRedemption.controller.js";

import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", requireAuth, createMealRedemption);

router.get("/:id", requireAuth, getMealRedemption);

export default router;