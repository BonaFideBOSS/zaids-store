import type { Metadata } from "next";

const DEFAULT_STORE_NAME = "Zaid's Store";
const DEFAULT_DESCRIPTION =
  "Shop the best products at Zaid's Store — your one-stop e-commerce destination in India.";

export function createMetadata({
  title,
  description,
  image,
  noIndex = false,
}: {
  title?: string;
  description?: string;
  image?: string;
  noIndex?: boolean;
} = {}): Metadata {
  const fullTitle = title
    ? `${title} | ${DEFAULT_STORE_NAME}`
    : DEFAULT_STORE_NAME;

  return {
    title: fullTitle,
    description: description || DEFAULT_DESCRIPTION,
    openGraph: {
      title: fullTitle,
      description: description || DEFAULT_DESCRIPTION,
      siteName: DEFAULT_STORE_NAME,
      ...(image && { images: [{ url: image }] }),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: fullTitle,
      description: description || DEFAULT_DESCRIPTION,
    },
    ...(noIndex && { robots: { index: false, follow: false } }),
  };
}

export function createProductMetadata({
  name,
  description,
  image,
  price,
}: {
  name: string;
  description?: string;
  image?: string;
  price?: string;
}): Metadata {
  return createMetadata({
    title: name,
    description:
      description?.slice(0, 160) || `Buy ${name} at ${DEFAULT_STORE_NAME}`,
    image,
  });
}
