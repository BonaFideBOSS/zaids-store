import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

/** Known setting keys — loosely validated so unknown keys are simply ignored. */
const KNOWN_KEYS = [
  "storeName",
  "heroTitle",
  "heroSubtitle",
  "heroImageUrl",
  "announcementBarText",
  "footerText",
] as const;

type SettingKey = (typeof KNOWN_KEYS)[number];

const putBodySchema = z
  .record(z.string(), z.string())
  .refine(
    (obj) => Object.keys(obj).length > 0,
    { message: "At least one setting key is required." },
  );

// ---------------------------------------------------------------------------
// GET /api/settings — Public. Returns all settings as { [key]: value }.
// ---------------------------------------------------------------------------

export async function GET() {
  try {
    const rows = await prisma.siteSettings.findMany();

    const settings: Record<string, string> = {};
    for (const row of rows) {
      settings[row.key] = row.value;
    }

    return NextResponse.json(settings);
  } catch (error) {
    console.error("[settings] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch settings." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// PUT /api/settings — Admin-only. Accepts { [key]: value } and upserts each.
// ---------------------------------------------------------------------------

export async function PUT(request: Request) {
  try {
    // Authenticate and authorise admin
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    if (session.user.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 },
      );
    }

    // Parse and validate body
    const body: unknown = await request.json();
    const parsed = putBodySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request body.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const data = parsed.data;

    // Filter to only known setting keys
    const entries = Object.entries(data).filter(
      (entry): entry is [SettingKey, string] =>
        (KNOWN_KEYS as readonly string[]).includes(entry[0]),
    );

    if (entries.length === 0) {
      return NextResponse.json(
        { error: "No valid setting keys provided." },
        { status: 400 },
      );
    }

    // Upsert each key-value pair in parallel
    await Promise.all(
      entries.map(([key, value]) =>
        prisma.siteSettings.upsert({
          where: { key },
          create: { key, value, type: "string" },
          update: { value },
        }),
      ),
    );

    // Return the full updated settings map
    const rows = await prisma.siteSettings.findMany();
    const settings: Record<string, string> = {};
    for (const row of rows) {
      settings[row.key] = row.value;
    }

    return NextResponse.json(settings);
  } catch (error) {
    console.error("[settings] PUT error:", error);
    return NextResponse.json(
      { error: "Failed to update settings." },
      { status: 500 },
    );
  }
}
