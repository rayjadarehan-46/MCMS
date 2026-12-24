import { Router } from "express";

import { getMessCustomers } from "../controllers/customer.controller.js";

import {
    requireAuth,
    requireOwner,
} from "../middleware/auth.middleware.js";

const router = Router();

// Owner: view customers belonging to their mess
router.get("/", requireAuth, requireOwner, getMessCustomers);

export default router;