
import { Router } from "express";

import {
  getMyTransactions,
  getMessTransactions,
} from "../controllers/transaction.controller.js";

import {
  requireAuth,
  requireOwner,
} from "../middleware/auth.middleware.js";

const router = Router();

// Customer: view personal transaction history
router.get("/my", requireAuth, getMyTransactions);

// Owner: view all transactions for their mess
router.get("/", requireAuth, requireOwner, getMessTransactions);

export default router;