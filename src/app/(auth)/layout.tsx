import Link from "next/link";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <Link
        href="/"
        className="mb-8 text-2xl font-bold tracking-tight"
      >
        Zaid&apos;s Store
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
