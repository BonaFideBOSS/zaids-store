import { prisma } from "@/lib/prisma";

const DEFAULT_HERO_TITLE = "Welcome to Zaid's Store";
const DEFAULT_HERO_SUBTITLE =
  "Discover quality products at great prices. Your one-stop shop for everything you need.";

async function getHeroSettings(): Promise<{
  title: string;
  subtitle: string;
}> {
  const settings = await prisma.siteSettings.findMany({
    where: { key: { in: ["heroTitle", "heroSubtitle"] } },
  });

  const settingsMap = new Map(settings.map((s) => [s.key, s.value]));

  return {
    title: settingsMap.get("heroTitle") ?? DEFAULT_HERO_TITLE,
    subtitle: settingsMap.get("heroSubtitle") ?? DEFAULT_HERO_SUBTITLE,
  };
}

export async function HeroSection() {
  const { title, subtitle } = await getHeroSettings();

  return (
    <section
      className="relative overflow-hidden bg-gradient-to-br from-primary/90 via-primary to-primary/80"
      aria-label="Hero banner"
    >
      {/* Decorative background pattern */}
      <div
        className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.1)_0%,transparent_50%)]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.08)_0%,transparent_40%)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-36">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-primary-foreground/80 sm:mt-6 sm:text-lg">
            {subtitle}
          </p>
        </div>
      </div>
    </section>
  );
}
