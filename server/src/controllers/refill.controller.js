
import { randomInt } from "node:crypto";

import RefillCode from "../models/RefillCode.js";
import { hashToken } from "../utils/hashToken.js";

const CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateRefillCode() {
  let value = "";

  for (let i = 0; i < 16; i++) {
    value += CHARACTERS[randomInt(CHARACTERS.length)];
  }

  return `MESS-${value.slice(0, 4)}-${value.slice(4, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}`;
}

export async function createRefillCode(req, res, next) {
  const MAX_ATTEMPTS = 5;

  try {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const code = generateRefillCode();
      const codeHash = hashToken(code);

      try {
        const refillCode = await RefillCode.create({
          codeHash,
          couponAmount: 30,
          messId: req.user.messId._id,
          createdByUserId: req.user._id,
        });

        return res.status(201).json({
          message: "Refill code generated successfully.",
          refillCode: {
            id: refillCode._id.toString(),
            code,
            couponAmount: refillCode.couponAmount,
            createdAt: refillCode.createdAt,
            expiresAt: refillCode.expiresAt,
          },
        });

      } catch (error) {
        if (error.code === 11000 && attempt < MAX_ATTEMPTS) {
          continue;
        }

        throw error;
      }
    }

    return res.status(500).json({
      message: "Could not generate a unique refill code. Please try again.",
    });

  } catch (error) {
    next(error);
  }
}
