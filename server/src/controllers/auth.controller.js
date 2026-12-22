
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { z } from "zod";

import Mess from "../models/Mess.js";
import User from "../models/User.js";
import Session from "../models/Session.js";

import { hashToken } from "../utils/hashToken.js";

const COOKIE_NAME = "mess_session";
const SESSION_DURATION = 30 * 24 * 60 * 60 * 1000;

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
  maxAge: SESSION_DURATION,
};

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72),
  messSlug: z.string().trim().min(2).max(80),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
});

function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, cookieOptions);
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });
}

async function createSession(userId, res) {
  const token = crypto.randomBytes(32).toString("hex");

  await Session.create({
    tokenHash: hashToken(token),
    userId,
    expiresAt: new Date(Date.now() + SESSION_DURATION),
  });

  setSessionCookie(res, token);
}

function publicUser(user) {
  const mess = user.messId;

  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    couponBalance: user.couponBalance,
    mess: {
      id: mess._id.toString(),
      name: mess.name,
      slug: mess.slug,
    },
  };
}

// REGISTER CUSTOMER
export async function register(req, res, next) {
  try {
    const result = registerSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Invalid registration details.",
        errors: result.error.flatten(),
      });
    }

    const { fullName, email, password, messSlug } = result.data;

    const normalizedEmail = email.toLowerCase();
    const normalizedSlug = messSlug.toLowerCase();

    const mess = await Mess.findOne({ slug: normalizedSlug });

    if (!mess) {
      return res.status(404).json({
        message: "Mess not found.",
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      fullName,
      email: normalizedEmail,
      passwordHash,
      messId: mess._id,
      role: "CUSTOMER",
    });

    await createSession(user._id, res);

    return res.status(201).json({
      message: "Registration successful.",
      user: publicUser({
        ...user.toObject(),
        _id: user._id,
        messId: mess,
      }),
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email already registered.",
      });
    }

    next(error);
  }
}

// LOGIN CUSTOMER OR OWNER
export async function login(req, res, next) {
  try {
    const result = loginSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Invalid login details.",
      });
    }

    const { email, password } = result.data;

    const user = await User.findOne({
      email: email.toLowerCase(),
    }).populate("messId");

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    await createSession(user._id, res);

    return res.status(200).json({
      message: "Login successful.",
      user: publicUser(user),
    });

  } catch (error) {
    next(error);
  }
}

// LOGOUT
export async function logout(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];

    if (token) {
      await Session.updateMany(
        {
          tokenHash: hashToken(token),
          revokedAt: null,
        },
        {
          $set: { revokedAt: new Date() },
        }
      );
    }

    clearSessionCookie(res);

    return res.status(200).json({
      message: "Logged out successfully.",
    });

  } catch (error) {
    next(error);
  }
}

// CURRENT USER
export async function getMe(req, res) {
  return res.status(200).json({
    user: publicUser(req.user),
  });
}
