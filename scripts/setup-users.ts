/**
 * Setup script to create test users in Firebase Auth
 * Usage: npx tsx scripts/setup-users.ts
 */

import { readFileSync } from "fs";
import { resolve } from "path";
import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

// Load .env.local manually
const envPath = resolve(__dirname, "..", ".env.local");
const envContent = readFileSync(envPath, "utf-8");
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eqIdx = trimmed.indexOf("=");
  if (eqIdx === -1) continue;
  const key = trimmed.slice(0, eqIdx);
  let value = trimmed.slice(eqIdx + 1);
  // Remove surrounding quotes
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1);
  }
  process.env[key] = value;
}

const app = initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID!,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL!,
    privateKey: process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
  }),
});

const auth = getAuth(app);
const db = getFirestore(app);

const users = [
  {
    email: "admin@roadai.ae",
    password: "Admin123!",
    displayName: "Admin User",
    role: "admin" as const,
  },
  {
    email: "operator@roadai.ae",
    password: "Operator123!",
    displayName: "Operator User",
    role: "operator" as const,
  },
];

async function setupUsers() {
  for (const user of users) {
    console.log(`Setting up ${user.role}: ${user.email}...`);

    let uid: string;

    try {
      // Check if user already exists
      const existing = await auth.getUserByEmail(user.email);
      uid = existing.uid;
      console.log(`  User already exists (${uid}), updating...`);
      await auth.updateUser(uid, {
        password: user.password,
        displayName: user.displayName,
      });
    } catch {
      // User doesn't exist, create it
      const created = await auth.createUser({
        email: user.email,
        password: user.password,
        displayName: user.displayName,
      });
      uid = created.uid;
      console.log(`  Created user (${uid})`);
    }

    // Set custom claims (role)
    await auth.setCustomUserClaims(uid, { role: user.role });
    console.log(`  Set role: ${user.role}`);

    // Create/update user document in Firestore
    await db.collection("users").doc(uid).set(
      {
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        active: true,
        lastLogin: Timestamp.now(),
        createdAt: Timestamp.now(),
      },
      { merge: true }
    );
    console.log(`  Firestore user doc created/updated`);
  }

  console.log("\n--- Setup Complete ---");
  console.log("Admin login:    admin@roadai.ae / Admin123!");
  console.log("Operator login: operator@roadai.ae / Operator123!");
  process.exit(0);
}

setupUsers().catch((err) => {
  console.error("Setup failed:", err);
  process.exit(1);
});
