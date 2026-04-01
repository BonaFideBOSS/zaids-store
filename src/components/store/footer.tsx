import Link from "next/link";

export function StoreFooter() {
  return (
    <footer className="border-t bg-muted/40">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-8 sm:flex-row sm:justify-between sm:px-6 lg:px-8">
        <p className="text-sm text-muted-foreground">
          &copy; 2026 Zaid&apos;s Store. All rights reserved.
        </p>

        <nav aria-label="Footer navigation">
          <ul className="flex items-center gap-6 text-sm text-muted-foreground">
            <li>
              <Link href="/" className="transition-colors hover:text-foreground">
                Home
              </Link>
            </li>
            <li>
              <Link
                href="/products"
                className="transition-colors hover:text-foreground"
              >
                Products
              </Link>
            </li>
            <li>
              <Link
                href="/sign-in"
                className="transition-colors hover:text-foreground"
              >
                Sign In
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
