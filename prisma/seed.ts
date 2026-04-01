/**
 * Prisma Seed Script
 *
 * Populates the database with sample data for development.
 * Idempotent: safe to run multiple times without creating duplicates.
 *
 * Usage: npx prisma db seed
 */

import { PrismaClient, Prisma } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// ---------------------------------------------------------------------------
// Prisma client (standalone, not using Next.js path aliases)
// ---------------------------------------------------------------------------

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

// ---------------------------------------------------------------------------
// Seed data definitions
// ---------------------------------------------------------------------------

const ADMIN_USER = {
  name: "Admin",
  email: "admin@zaidsstore.com",
  role: "admin",
  emailVerified: true,
} as const;

const CATEGORIES = [
  {
    name: "Electronics",
    slug: "electronics",
    description: "Smartphones, laptops, audio gear, and more.",
    displayOrder: 1,
  },
  {
    name: "Clothing",
    slug: "clothing",
    description: "Apparel for men, women, and kids.",
    displayOrder: 2,
  },
  {
    name: "Home & Kitchen",
    slug: "home-kitchen",
    description: "Furniture, cookware, and home essentials.",
    displayOrder: 3,
  },
  {
    name: "Books",
    slug: "books",
    description: "Fiction, non-fiction, and academic titles.",
    displayOrder: 4,
  },
  {
    name: "Sports & Outdoors",
    slug: "sports-outdoors",
    description: "Equipment and gear for every sport.",
    displayOrder: 5,
  },
] as const;

const BRANDS = [
  {
    name: "Samsung",
    slug: "samsung",
    description:
      "Global leader in electronics, from smartphones to home appliances.",
  },
  {
    name: "Nike",
    slug: "nike",
    description:
      "Iconic sportswear and athletic footwear brand.",
  },
  {
    name: "IKEA",
    slug: "ikea",
    description:
      "Affordable, Scandinavian-designed furniture and home accessories.",
  },
  {
    name: "Penguin Books",
    slug: "penguin-books",
    description:
      "One of the world's most recognised and respected publishing houses.",
  },
  {
    name: "Adidas",
    slug: "adidas",
    description:
      "Premium sportswear, footwear, and accessories.",
  },
] as const;

interface ProductSeed {
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  sku: string;
  stock: number;
  isFeatured: boolean;
  categorySlug: string;
  brandSlug: string;
  images: { url: string; altText: string }[];
}

const PRODUCTS: ProductSeed[] = [
  // --- Electronics (Samsung) ---
  {
    name: "Samsung Galaxy S24 Ultra",
    slug: "samsung-galaxy-s24-ultra",
    description:
      "The ultimate smartphone experience with **200MP camera**, S Pen, and titanium frame. Powered by Snapdragon 8 Gen 3.",
    price: 49999,
    compareAtPrice: 54999,
    sku: "ZS-ELEC-001",
    stock: 25,
    isFeatured: true,
    categorySlug: "electronics",
    brandSlug: "samsung",
    images: [
      {
        url: "https://placehold.co/600x600?text=Galaxy+S24+Ultra+Front",
        altText: "Samsung Galaxy S24 Ultra front view",
      },
      {
        url: "https://placehold.co/600x600?text=Galaxy+S24+Ultra+Back",
        altText: "Samsung Galaxy S24 Ultra back view",
      },
    ],
  },
  {
    name: "Samsung Galaxy Buds3 Pro",
    slug: "samsung-galaxy-buds3-pro",
    description:
      "Premium wireless earbuds with **adaptive ANC**, 360 Audio, and all-day battery life.",
    price: 7999,
    compareAtPrice: 9999,
    sku: "ZS-ELEC-002",
    stock: 60,
    isFeatured: false,
    categorySlug: "electronics",
    brandSlug: "samsung",
    images: [
      {
        url: "https://placehold.co/600x600?text=Galaxy+Buds3+Pro",
        altText: "Samsung Galaxy Buds3 Pro",
      },
    ],
  },
  {
    name: "Samsung 55\" Crystal 4K TV",
    slug: "samsung-55-crystal-4k-tv",
    description:
      "Stunning **Crystal UHD** display with smart TV features, HDR10+, and a sleek design.",
    price: 39999,
    compareAtPrice: 45999,
    sku: "ZS-ELEC-003",
    stock: 12,
    isFeatured: true,
    categorySlug: "electronics",
    brandSlug: "samsung",
    images: [
      {
        url: "https://placehold.co/600x600?text=Samsung+55+4K+TV",
        altText: "Samsung 55 inch Crystal 4K TV",
      },
      {
        url: "https://placehold.co/600x600?text=Samsung+TV+Side",
        altText: "Samsung 55 inch Crystal 4K TV side view",
      },
    ],
  },
  {
    name: "Samsung 980 Pro SSD 1TB",
    slug: "samsung-980-pro-ssd-1tb",
    description:
      "Blazing fast NVMe M.2 SSD with **7,000 MB/s** read speeds. Perfect for gaming and professional workloads.",
    price: 6499,
    sku: "ZS-ELEC-004",
    stock: 80,
    isFeatured: false,
    categorySlug: "electronics",
    brandSlug: "samsung",
    images: [
      {
        url: "https://placehold.co/600x600?text=Samsung+980+Pro+SSD",
        altText: "Samsung 980 Pro SSD 1TB",
      },
    ],
  },
  // --- Clothing (Nike) ---
  {
    name: "Nike Air Max 270",
    slug: "nike-air-max-270",
    description:
      "Lifestyle sneaker featuring the tallest **Air unit** yet for all-day comfort. Available in multiple colourways.",
    price: 8995,
    compareAtPrice: 10995,
    sku: "ZS-CLTH-001",
    stock: 45,
    isFeatured: true,
    categorySlug: "clothing",
    brandSlug: "nike",
    images: [
      {
        url: "https://placehold.co/600x600?text=Air+Max+270+Side",
        altText: "Nike Air Max 270 side view",
      },
      {
        url: "https://placehold.co/600x600?text=Air+Max+270+Top",
        altText: "Nike Air Max 270 top view",
      },
    ],
  },
  {
    name: "Nike Dri-FIT Running T-Shirt",
    slug: "nike-dri-fit-running-tshirt",
    description:
      "Lightweight, sweat-wicking **Dri-FIT** fabric keeps you dry and comfortable during every run.",
    price: 1495,
    sku: "ZS-CLTH-002",
    stock: 100,
    isFeatured: false,
    categorySlug: "clothing",
    brandSlug: "nike",
    images: [
      {
        url: "https://placehold.co/600x600?text=Nike+Dri-FIT+Tee",
        altText: "Nike Dri-FIT Running T-Shirt",
      },
    ],
  },
  {
    name: "Nike Club Fleece Joggers",
    slug: "nike-club-fleece-joggers",
    description:
      "Soft brushed-back fleece joggers with an **elastic waistband** and tapered legs for a clean look.",
    price: 2795,
    compareAtPrice: 3295,
    sku: "ZS-CLTH-003",
    stock: 70,
    isFeatured: false,
    categorySlug: "clothing",
    brandSlug: "nike",
    images: [
      {
        url: "https://placehold.co/600x600?text=Nike+Fleece+Joggers",
        altText: "Nike Club Fleece Joggers",
      },
    ],
  },
  {
    name: "Nike Brasilia Training Backpack",
    slug: "nike-brasilia-training-backpack",
    description:
      "Durable backpack with **multiple compartments**, padded straps, and water-resistant base.",
    price: 2495,
    sku: "ZS-CLTH-004",
    stock: 55,
    isFeatured: false,
    categorySlug: "clothing",
    brandSlug: "nike",
    images: [
      {
        url: "https://placehold.co/600x600?text=Nike+Brasilia+Backpack",
        altText: "Nike Brasilia Training Backpack",
      },
    ],
  },
  // --- Home & Kitchen (IKEA) ---
  {
    name: "IKEA KALLAX Shelf Unit",
    slug: "ikea-kallax-shelf-unit",
    description:
      "Versatile **4x2 shelving** unit in white. Use as a room divider, bookshelf, or TV stand.",
    price: 5999,
    compareAtPrice: 7499,
    sku: "ZS-HOME-001",
    stock: 18,
    isFeatured: true,
    categorySlug: "home-kitchen",
    brandSlug: "ikea",
    images: [
      {
        url: "https://placehold.co/600x600?text=IKEA+KALLAX+Shelf",
        altText: "IKEA KALLAX Shelf Unit",
      },
      {
        url: "https://placehold.co/600x600?text=KALLAX+Detail",
        altText: "IKEA KALLAX Shelf Unit detail",
      },
    ],
  },
  {
    name: "IKEA VARDAGEN Cast Iron Pot",
    slug: "ikea-vardagen-cast-iron-pot",
    description:
      "5L enamelled **cast iron** pot ideal for slow cooking, stews, and baking bread.",
    price: 3499,
    sku: "ZS-HOME-002",
    stock: 30,
    isFeatured: false,
    categorySlug: "home-kitchen",
    brandSlug: "ikea",
    images: [
      {
        url: "https://placehold.co/600x600?text=IKEA+VARDAGEN+Pot",
        altText: "IKEA VARDAGEN Cast Iron Pot",
      },
    ],
  },
  {
    name: "IKEA MALM Bed Frame",
    slug: "ikea-malm-bed-frame",
    description:
      "Clean-lined queen-size **bed frame** with under-bed storage drawers. Available in white or oak.",
    price: 14999,
    compareAtPrice: 17999,
    sku: "ZS-HOME-003",
    stock: 8,
    isFeatured: true,
    categorySlug: "home-kitchen",
    brandSlug: "ikea",
    images: [
      {
        url: "https://placehold.co/600x600?text=IKEA+MALM+Bed",
        altText: "IKEA MALM Bed Frame",
      },
      {
        url: "https://placehold.co/600x600?text=MALM+Storage",
        altText: "IKEA MALM Bed Frame storage drawers",
      },
    ],
  },
  {
    name: "IKEA FEJKA Artificial Plant Set",
    slug: "ikea-fejka-artificial-plant-set",
    description:
      "Set of 3 realistic **artificial plants** in ceramic pots. No watering needed.",
    price: 999,
    sku: "ZS-HOME-004",
    stock: 90,
    isFeatured: false,
    categorySlug: "home-kitchen",
    brandSlug: "ikea",
    images: [
      {
        url: "https://placehold.co/600x600?text=IKEA+FEJKA+Plants",
        altText: "IKEA FEJKA Artificial Plant Set",
      },
    ],
  },
  // --- Books (Penguin Books) ---
  {
    name: "Atomic Habits by James Clear",
    slug: "atomic-habits-james-clear",
    description:
      "An easy and proven way to **build good habits** and break bad ones. Over 15 million copies sold worldwide.",
    price: 599,
    compareAtPrice: 799,
    sku: "ZS-BOOK-001",
    stock: 100,
    isFeatured: true,
    categorySlug: "books",
    brandSlug: "penguin-books",
    images: [
      {
        url: "https://placehold.co/600x600?text=Atomic+Habits",
        altText: "Atomic Habits by James Clear book cover",
      },
    ],
  },
  {
    name: "Sapiens by Yuval Noah Harari",
    slug: "sapiens-yuval-noah-harari",
    description:
      "A brief history of **humankind** exploring how Homo sapiens came to dominate the planet.",
    price: 699,
    sku: "ZS-BOOK-002",
    stock: 75,
    isFeatured: false,
    categorySlug: "books",
    brandSlug: "penguin-books",
    images: [
      {
        url: "https://placehold.co/600x600?text=Sapiens",
        altText: "Sapiens by Yuval Noah Harari book cover",
      },
    ],
  },
  {
    name: "The Psychology of Money",
    slug: "psychology-of-money",
    description:
      "Morgan Housel explores how people think about **money** and the strange ways we behave with it.",
    price: 499,
    compareAtPrice: 599,
    sku: "ZS-BOOK-003",
    stock: 85,
    isFeatured: false,
    categorySlug: "books",
    brandSlug: "penguin-books",
    images: [
      {
        url: "https://placehold.co/600x600?text=Psychology+of+Money",
        altText: "The Psychology of Money book cover",
      },
    ],
  },
  {
    name: "1984 by George Orwell",
    slug: "1984-george-orwell",
    description:
      "The dystopian classic about a society under total **surveillance** and thought control. A must-read.",
    price: 399,
    sku: "ZS-BOOK-004",
    stock: 60,
    isFeatured: false,
    categorySlug: "books",
    brandSlug: "penguin-books",
    images: [
      {
        url: "https://placehold.co/600x600?text=1984+Orwell",
        altText: "1984 by George Orwell book cover",
      },
    ],
  },
  // --- Sports & Outdoors (Adidas) ---
  {
    name: "Adidas Ultraboost 24 Running Shoes",
    slug: "adidas-ultraboost-24",
    description:
      "Premium running shoes with **Boost midsole** and Primeknit upper for energy return and comfort.",
    price: 12999,
    compareAtPrice: 15999,
    sku: "ZS-SPRT-001",
    stock: 35,
    isFeatured: true,
    categorySlug: "sports-outdoors",
    brandSlug: "adidas",
    images: [
      {
        url: "https://placehold.co/600x600?text=Ultraboost+24+Side",
        altText: "Adidas Ultraboost 24 side view",
      },
      {
        url: "https://placehold.co/600x600?text=Ultraboost+24+Sole",
        altText: "Adidas Ultraboost 24 sole",
      },
    ],
  },
  {
    name: "Adidas Predator Pro Football Boots",
    slug: "adidas-predator-pro-football-boots",
    description:
      "Laceless **Controlskin** upper with Facetframe outsole for ultimate ball control on firm ground.",
    price: 18999,
    sku: "ZS-SPRT-002",
    stock: 20,
    isFeatured: false,
    categorySlug: "sports-outdoors",
    brandSlug: "adidas",
    images: [
      {
        url: "https://placehold.co/600x600?text=Predator+Pro+Boots",
        altText: "Adidas Predator Pro Football Boots",
      },
      {
        url: "https://placehold.co/600x600?text=Predator+Pro+Detail",
        altText: "Adidas Predator Pro Football Boots detail",
      },
    ],
  },
  {
    name: "Adidas Tiro 24 Training Pants",
    slug: "adidas-tiro-24-training-pants",
    description:
      "Slim-fit training pants with **AEROREADY** moisture-absorbing technology and zip pockets.",
    price: 2999,
    sku: "ZS-SPRT-003",
    stock: 65,
    isFeatured: false,
    categorySlug: "sports-outdoors",
    brandSlug: "adidas",
    images: [
      {
        url: "https://placehold.co/600x600?text=Adidas+Tiro+24+Pants",
        altText: "Adidas Tiro 24 Training Pants",
      },
    ],
  },
  {
    name: "Adidas Pro Bounce Basketball",
    slug: "adidas-pro-bounce-basketball",
    description:
      "Official size 7 **indoor/outdoor** basketball with durable rubber cover and deep channel design.",
    price: 1499,
    sku: "ZS-SPRT-004",
    stock: 40,
    isFeatured: false,
    categorySlug: "sports-outdoors",
    brandSlug: "adidas",
    images: [
      {
        url: "https://placehold.co/600x600?text=Adidas+Basketball",
        altText: "Adidas Pro Bounce Basketball",
      },
    ],
  },
];

const SITE_SETTINGS: { key: string; value: string; type: string }[] = [
  { key: "storeName", value: "Zaid's Store", type: "string" },
  {
    key: "heroTitle",
    value: "Welcome to Zaid's Store",
    type: "string",
  },
  {
    key: "heroSubtitle",
    value: "Shop the best products",
    type: "string",
  },
  {
    key: "footerText",
    value: "\u00a9 2026 Zaid's Store",
    type: "string",
  },
];

// ---------------------------------------------------------------------------
// Seed functions
// ---------------------------------------------------------------------------

async function seedAdminUser(): Promise<void> {
  const user = await prisma.user.upsert({
    where: { email: ADMIN_USER.email },
    update: {
      name: ADMIN_USER.name,
      role: ADMIN_USER.role,
      emailVerified: ADMIN_USER.emailVerified,
    },
    create: {
      name: ADMIN_USER.name,
      email: ADMIN_USER.email,
      role: ADMIN_USER.role,
      emailVerified: ADMIN_USER.emailVerified,
    },
  });
  console.log(`  Admin user: ${user.email} (id: ${user.id})`);
}

async function seedCategories(): Promise<void> {
  for (const cat of CATEGORIES) {
    const imageUrl = `https://placehold.co/400x300?text=${encodeURIComponent(cat.name)}`;
    const category = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        imageUrl,
        displayOrder: cat.displayOrder,
        isActive: true,
      },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        imageUrl,
        displayOrder: cat.displayOrder,
        isActive: true,
      },
    });
    console.log(`  Category: ${category.name} (${category.slug})`);
  }
}

async function seedBrands(): Promise<void> {
  for (const b of BRANDS) {
    const logoUrl = `https://placehold.co/200x200?text=${encodeURIComponent(b.name)}`;
    const brand = await prisma.brand.upsert({
      where: { slug: b.slug },
      update: {
        name: b.name,
        description: b.description,
        logoUrl,
        isActive: true,
      },
      create: {
        name: b.name,
        slug: b.slug,
        description: b.description,
        logoUrl,
        isActive: true,
      },
    });
    console.log(`  Brand: ${brand.name} (${brand.slug})`);
  }
}

async function seedProducts(): Promise<void> {
  // Pre-fetch categories and brands so we can resolve slugs to IDs
  const categories = await prisma.category.findMany();
  const brands = await prisma.brand.findMany();

  const categoryMap = new Map(categories.map((c) => [c.slug, c.id]));
  const brandMap = new Map(brands.map((b) => [b.slug, b.id]));

  for (const p of PRODUCTS) {
    const categoryId = categoryMap.get(p.categorySlug);
    const brandId = brandMap.get(p.brandSlug);

    if (!categoryId) {
      console.warn(`  Skipping "${p.name}": category "${p.categorySlug}" not found`);
      continue;
    }
    if (!brandId) {
      console.warn(`  Skipping "${p.name}": brand "${p.brandSlug}" not found`);
      continue;
    }

    const product = await prisma.product.upsert({
      where: { sku: p.sku },
      update: {
        name: p.name,
        slug: p.slug,
        description: p.description,
        price: new Prisma.Decimal(p.price),
        compareAtPrice: p.compareAtPrice
          ? new Prisma.Decimal(p.compareAtPrice)
          : null,
        stock: p.stock,
        isFeatured: p.isFeatured,
        isActive: true,
        categoryId,
        brandId,
      },
      create: {
        name: p.name,
        slug: p.slug,
        description: p.description,
        price: new Prisma.Decimal(p.price),
        compareAtPrice: p.compareAtPrice
          ? new Prisma.Decimal(p.compareAtPrice)
          : null,
        sku: p.sku,
        stock: p.stock,
        isFeatured: p.isFeatured,
        isActive: true,
        categoryId,
        brandId,
      },
    });

    // Upsert images: delete existing images for this product then re-create.
    // This keeps the seed idempotent while supporting image list changes.
    await prisma.productImage.deleteMany({
      where: { productId: product.id },
    });

    for (let i = 0; i < p.images.length; i++) {
      await prisma.productImage.create({
        data: {
          url: p.images[i].url,
          altText: p.images[i].altText,
          displayOrder: i,
          productId: product.id,
        },
      });
    }

    console.log(
      `  Product: ${product.name} (${product.sku}) - ${p.images.length} image(s)`
    );
  }
}

async function seedSiteSettings(): Promise<void> {
  for (const setting of SITE_SETTINGS) {
    const result = await prisma.siteSettings.upsert({
      where: { key: setting.key },
      update: {
        value: setting.value,
        type: setting.type,
      },
      create: {
        key: setting.key,
        value: setting.value,
        type: setting.type,
      },
    });
    console.log(`  Setting: ${result.key} = "${result.value}"`);
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  console.log("Seeding database...\n");

  console.log("[1/5] Admin user");
  await seedAdminUser();

  console.log("\n[2/5] Categories");
  await seedCategories();

  console.log("\n[3/5] Brands");
  await seedBrands();

  console.log("\n[4/5] Products (with images)");
  await seedProducts();

  console.log("\n[5/5] Site settings");
  await seedSiteSettings();

  console.log("\nSeed complete.");
}

main()
  .catch((e: unknown) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
