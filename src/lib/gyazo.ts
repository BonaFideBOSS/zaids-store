import { serverEnv } from "@/lib/env";

// =============================================================================
// Types
// =============================================================================

export interface GyazoUploadResult {
  /** Direct image URL (e.g. https://i.gyazo.com/xxx.png) */
  url: string;
  /** Unique Gyazo image identifier */
  imageId: string;
  /** Permalink page URL (e.g. https://gyazo.com/xxx) */
  permalinkUrl: string;
}

interface GyazoApiResponse {
  url: string;
  image_id: string;
  permalink_url: string;
}

// =============================================================================
// Upload service
// =============================================================================

const GYAZO_UPLOAD_URL = "https://upload.gyazo.com/api/upload";

/**
 * Uploads an image buffer to Gyazo and returns the resulting URLs.
 *
 * @param buffer  - Raw image data (PNG, JPEG, WebP, etc.)
 * @param filename - Filename including extension (e.g. "product-photo.png")
 * @returns Gyazo URLs and image ID
 * @throws Error if the access token is missing/invalid or the upload fails
 */
export async function uploadToGyazo(
  buffer: Buffer,
  filename: string,
): Promise<GyazoUploadResult> {
  const token = serverEnv.GYAZO_ACCESS_TOKEN;

  if (!token) {
    throw new Error(
      "Gyazo access token is not configured. Set GYAZO_ACCESS_TOKEN in your environment.",
    );
  }

  const formData = new FormData();
  // Copy to a fresh ArrayBuffer so TypeScript accepts it as BlobPart
  // (Buffer.buffer may be SharedArrayBuffer which is incompatible with Blob)
  const arrayBuffer = buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  ) as ArrayBuffer;

  formData.append(
    "imagedata",
    new Blob([arrayBuffer]),
    filename,
  );

  let response: Response;

  try {
    response = await fetch(GYAZO_UPLOAD_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
  } catch (error) {
    throw new Error(
      `Gyazo upload request failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");

    if (response.status === 401 || response.status === 403) {
      throw new Error(
        `Gyazo authentication failed (${response.status}). Verify your GYAZO_ACCESS_TOKEN is valid.`,
      );
    }

    throw new Error(
      `Gyazo upload failed with status ${response.status}: ${body || response.statusText}`,
    );
  }

  let json: GyazoApiResponse;

  try {
    json = (await response.json()) as GyazoApiResponse;
  } catch {
    throw new Error("Gyazo returned an invalid JSON response.");
  }

  if (!json.url || !json.image_id || !json.permalink_url) {
    throw new Error(
      "Gyazo response is missing required fields (url, image_id, permalink_url).",
    );
  }

  return {
    url: json.url,
    imageId: json.image_id,
    permalinkUrl: json.permalink_url,
  };
}
