import { removeBackground as removeBg } from "@imgly/background-removal-node";

// =============================================================================
// Background removal service
// =============================================================================

/**
 * Removes the background from an image, producing a PNG with a transparent
 * background.
 *
 * Uses the `@imgly/background-removal-node` ONNX-based model locally — no
 * external API calls are made.
 *
 * @param imageBuffer - Raw image data (PNG, JPEG, WebP, etc.)
 * @returns PNG buffer with the background replaced by transparency
 * @throws Error if the image cannot be processed
 */
export async function removeBackground(
  imageBuffer: Buffer,
): Promise<Buffer> {
  let resultBlob: Blob;

  try {
    resultBlob = await removeBg(imageBuffer, {
      output: {
        format: "image/png",
        quality: 0.9,
      },
    });
  } catch (error) {
    throw new Error(
      `Background removal failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  // Convert the Blob returned by the library back into a Node.js Buffer
  const arrayBuffer = await resultBlob.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
