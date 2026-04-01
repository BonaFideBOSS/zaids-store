import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { uploadToGyazo } from "@/lib/gyazo";
import { removeBackground } from "@/lib/background-removal";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function POST(request: NextRequest) {
  try {
    // -----------------------------------------------------------------------
    // 1. Authenticate the user and verify admin role
    // -----------------------------------------------------------------------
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

    // -----------------------------------------------------------------------
    // 2. Parse multipart form data and extract the file
    // -----------------------------------------------------------------------
    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid form data. Expected multipart/form-data." },
        { status: 400 },
      );
    }

    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Missing required field: file." },
        { status: 400 },
      );
    }

    // -----------------------------------------------------------------------
    // 3. Validate file type
    // -----------------------------------------------------------------------
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          error: `Unsupported file type: ${file.type}. Allowed types: ${ALLOWED_TYPES.join(", ")}.`,
        },
        { status: 400 },
      );
    }

    // -----------------------------------------------------------------------
    // 4. Validate file size
    // -----------------------------------------------------------------------
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File too large. Maximum size is 10 MB." },
        { status: 413 },
      );
    }

    // -----------------------------------------------------------------------
    // 5. Convert file to buffer
    // -----------------------------------------------------------------------
    let buffer: Buffer = Buffer.from(await file.arrayBuffer());

    // -----------------------------------------------------------------------
    // 6. Optionally remove background
    // -----------------------------------------------------------------------
    const removeBg = request.nextUrl.searchParams.get("removeBg");

    if (removeBg === "true") {
      buffer = await removeBackground(buffer);
    }

    // -----------------------------------------------------------------------
    // 7. Upload to Gyazo
    // -----------------------------------------------------------------------
    const result = await uploadToGyazo(buffer, file.name);

    // -----------------------------------------------------------------------
    // 8. Return the result
    // -----------------------------------------------------------------------
    return NextResponse.json(
      { url: result.url, imageId: result.imageId },
      { status: 200 },
    );
  } catch (error) {
    console.error("[upload] Image upload failed:", error);

    const message =
      error instanceof Error ? error.message : "Unknown error occurred";

    return NextResponse.json(
      { error: `Image upload failed: ${message}` },
      { status: 500 },
    );
  }
}
