
import Session from "../models/Session.js";
import { hashToken } from "../utils/hashToken.js";
import { cookieOptions } from "../controllers/auth.controller.js";

const COOKIE_NAME = "mess_session";
const SESSION_DURATION = 30 * 24 * 60 * 60 * 1000;

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];

    if (!token) {
      return res.status(401).json({
        message: "Authentication required.",
      });
    }

    const session = await Session.findOne({
      tokenHash: hashToken(token),
    }).populate({
      path: "userId",
      populate: {
        path: "messId",
      },
    });

    if (
      !session ||
      !session.userId ||
      session.revokedAt ||
      session.expiresAt <= new Date()
    ) {
      return res.status(401).json({
        message: "Session expired. Please log in again.",
      });
    }

    const now = new Date();

    if (
      session.expiresAt.getTime() - now.getTime() <
      15 * 24 * 60 * 60 * 1000
    ) {
      await Session.findByIdAndUpdate(session._id, {
        $set: {
          expiresAt: new Date(now.getTime() + SESSION_DURATION),
          lastUsedAt: now,
        },
      });
    }

    res.cookie(COOKIE_NAME, token, cookieOptions);

    req.user = session.userId;
    req.sessionId = session._id;

    next();

  } catch (error) {
    next(error);
  }
}

export function requireOwner(req, res, next) {
  if (!req.user || req.user.role !== "OWNER") {
    return res.status(403).json({
      message: "Owner access required.",
    });
  }

  next();
}
