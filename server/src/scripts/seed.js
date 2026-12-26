import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);
import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

import { connectDB } from "../config/database.js";
import Mess from "../models/Mess.js";
import User from "../models/User.js";

async function seed() {
  const {
    INITIAL_MESS_NAME,
    INITIAL_MESS_SLUG,
    INITIAL_OWNER_NAME,
    INITIAL_OWNER_EMAIL,
    INITIAL_OWNER_PASSWORD,
  } = process.env;

  if (
    !INITIAL_MESS_NAME ||
    !INITIAL_MESS_SLUG ||
    !INITIAL_OWNER_NAME ||
    !INITIAL_OWNER_EMAIL ||
    !INITIAL_OWNER_PASSWORD
  ) {
    throw new Error("Missing seed environment variables.");
  }

  await connectDB();

  const mess = await Mess.findOneAndUpdate(
    {
      slug: INITIAL_MESS_SLUG.toLowerCase(),
    },
    {
      $setOnInsert: {
        name: INITIAL_MESS_NAME,
        slug: INITIAL_MESS_SLUG.toLowerCase(),
      },
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );

  const email = INITIAL_OWNER_EMAIL.toLowerCase();

  const existingOwner = await User.findOne({ email });

  if (existingOwner) {
    if (
      existingOwner.role !== "OWNER" ||
      !existingOwner.messId.equals(mess._id)
    ) {
      throw new Error("This email belongs to another account.");
    }

    console.log("Owner already exists.");
  } else {
    const passwordHash = await bcrypt.hash(
      INITIAL_OWNER_PASSWORD,
      12
    );

    await User.create({
      fullName: INITIAL_OWNER_NAME,
      email,
      passwordHash,
      role: "OWNER",
      messId: mess._id,
    });

    console.log("Initial owner created.");
  }

  console.log("Mess:", mess.name);
  console.log("Slug:", mess.slug);
}

seed()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
