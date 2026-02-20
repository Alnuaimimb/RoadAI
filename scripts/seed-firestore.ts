/**
 * Seed script for Firestore
 * Usage: npx tsx scripts/seed-firestore.ts
 */

import { readFileSync } from "fs";
import { resolve } from "path";
import { initializeApp, cert } from "firebase-admin/app";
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

const db = getFirestore(app);

const VIOLATION_TYPES = ["speeding", "red_light", "illegal_parking", "wrong_way", "no_seatbelt", "phone_usage", "illegal_turn", "tint_violation"];
const STATUSES = ["pending", "verified", "rejected"];

const cameras = [
  { id: "cam001", name: "Highway 1 - KM 45", location: "25.2048, 55.2708", status: "online", config: { confidenceThreshold: 0.75, enabledViolationTypes: ["speeding", "wrong_way"] } },
  { id: "cam002", name: "Main St & 5th Ave", location: "25.1972, 55.2744", status: "online", config: { confidenceThreshold: 0.8, enabledViolationTypes: ["red_light", "phone_usage", "illegal_turn"] } },
  { id: "cam003", name: "Downtown Plaza", location: "25.2040, 55.2686", status: "online", config: { confidenceThreshold: 0.75, enabledViolationTypes: ["illegal_parking", "illegal_turn"] } },
  { id: "cam004", name: "School Zone - East", location: "25.2100, 55.2800", status: "offline", config: { confidenceThreshold: 0.7, enabledViolationTypes: ["speeding", "no_seatbelt"] } },
  { id: "cam005", name: "Industrial Zone", location: "25.1900, 55.2650", status: "maintenance", config: { confidenceThreshold: 0.8, enabledViolationTypes: ["speeding", "tint_violation"] } },
];

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function seed() {
  console.log("Seeding cameras...");
  for (const cam of cameras) {
    await db.collection("cameras").doc(cam.id).set({
      ...cam,
      lastEventAt: Timestamp.now(),
      createdAt: Timestamp.fromDate(new Date("2024-01-15")),
    });
  }

  console.log("Seeding violations...");
  for (let i = 0; i < 50; i++) {
    const cam = randomElement(cameras);
    const type = randomElement(VIOLATION_TYPES);
    const status = randomElement(STATUSES);
    const confidence = 0.6 + Math.random() * 0.39;
    const hoursAgo = Math.random() * 168;
    const timestamp = Timestamp.fromDate(new Date(Date.now() - hoursAgo * 60 * 60 * 1000));
    const plate = `${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${String.fromCharCode(65 + Math.floor(Math.random() * 26))} ${Math.floor(1000 + Math.random() * 9000)}`;

    const violationRef = db.collection("violations").doc();
    await violationRef.set({
      plateNumber: plate,
      violationType: type,
      status,
      confidence: Math.round(confidence * 100) / 100,
      cameraId: cam.id,
      cameraName: cam.name,
      timestamp,
      notes: "",
      auditTrail: [{
        id: `audit_${Date.now()}_${i}`,
        action: "Detection created",
        userId: "system",
        userName: "System",
        timestamp,
      }],
    });

    // Create alert for each violation
    const severities = ["low", "medium", "high", "critical"];
    const severity = confidence > 0.9 ? "critical" : confidence > 0.8 ? "high" : confidence > 0.7 ? "medium" : "low";
    await db.collection("alerts").add({
      violationId: violationRef.id,
      title: `${type.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())} Detected`,
      description: `${plate} - ${cam.name}`,
      severity,
      cameraId: cam.id,
      cameraName: cam.name,
      timestamp,
      acknowledged: Math.random() > 0.6,
    });
  }

  console.log("Seeding daily aggregates...");
  for (let d = 0; d < 30; d++) {
    const date = new Date();
    date.setDate(date.getDate() - (29 - d));
    const dateStr = date.toISOString().split("T")[0];
    const total = Math.floor(Math.random() * 20) + 10;

    await db.collection("dailyAggregates").doc(dateStr).set({
      date: dateStr,
      total,
      byType: Object.fromEntries(VIOLATION_TYPES.map((t) => [t, Math.floor(Math.random() * 5)])),
      byStatus: { pending: Math.floor(total * 0.4), verified: Math.floor(total * 0.45), rejected: Math.floor(total * 0.15) },
      byCamera: Object.fromEntries(cameras.map((c) => [c.id, Math.floor(Math.random() * 8)])),
      byHour: Array.from({ length: 24 }, (_, i) => (i >= 7 && i <= 9) || (i >= 16 && i <= 19) ? Math.floor(Math.random() * 5) + 2 : Math.floor(Math.random() * 2)),
    });
  }

  console.log("Seed complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
