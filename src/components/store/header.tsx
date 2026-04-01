"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Search,
  Menu,
  User,
  LogOut,
  Package,
  LogIn,
} from "lucide-react";

import { useSession, signOut } from "@/hooks/use-session";
import { useCartStore } from "@/lib/cart-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";

// ---------------------------------------------------------------------------
// Search form (shared between desktop and mobile)
// ---------------------------------------------------------------------------

function SearchForm({ onSubmit }: { onSubmit?: () => void }) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length === 0) return;
    router.push(`/products?search=${encodeURIComponent(trimmed)}`);
    setQuery("");
    onSubmit?.();
  }

  return (
    <form onSubmit={handleSubmit} className="relative flex items-center">
      <Search className="pointer-events-none absolute left-2.5 size-4 text-muted-foreground" />
      <Input
        type="search"
        placeholder="Search products..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="pl-8"
        aria-label="Search products"
      />
    </form>
  );
}

// ---------------------------------------------------------------------------
// Cart button
// ---------------------------------------------------------------------------

function CartButton() {
  const totalCount = useCartStore((s) => s.totalCount);

  return (
    <Link
      href="/cart"
      aria-label={`Shopping cart with ${totalCount} items`}
      className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground h-9 w-9"
    >
      <span className="relative">
        <ShoppingCart className="size-5" />
        {totalCount > 0 && (
          <Badge
            variant="default"
            className="absolute -top-2.5 -right-2.5 flex size-4 items-center justify-center p-0 text-[10px]"
          >
            {totalCount > 99 ? "99+" : totalCount}
          </Badge>
        )}
      </span>
    </Link>
  );
}

// ---------------------------------------------------------------------------
// User menu (desktop dropdown)
// ---------------------------------------------------------------------------

function UserMenu() {
  const { user, isLoading } = useSession();

  if (isLoading) {
    return (
      <Button variant="ghost" size="icon" disabled aria-label="Loading user">
        <User className="size-5" />
      </Button>
    );
  }

  if (!user) {
    return (
      <Link
        href="/sign-in"
        aria-label="Sign in"
        className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground h-9 w-9"
      >
        <User className="size-5" />
      </Link>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" aria-label="User menu">
            <User className="size-5" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" sideOffset={8}>
        <DropdownMenuItem
          render={<Link href="/orders" />}
        >
          <Package className="size-4" />
          My Orders
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => signOut()}
        >
          <LogOut className="size-4" />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ---------------------------------------------------------------------------
// Navigation links
// ---------------------------------------------------------------------------

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
] as const;

// ---------------------------------------------------------------------------
// Mobile menu
// ---------------------------------------------------------------------------

function MobileMenu() {
  const { user, isLoading } = useSession();
  const [open, setOpen] = React.useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </Button>
        }
      />
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>Zaid&apos;s Store</SheetTitle>
        </SheetHeader>

        <nav className="flex flex-col gap-2 px-4">
          <div className="mb-2">
            <SearchForm onSubmit={() => setOpen(false)} />
          </div>

          {NAV_LINKS.map((link) => (
            <SheetClose key={link.href} render={<Link href={link.href} />}>
              <span className="block rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground">
                {link.label}
              </span>
            </SheetClose>
          ))}

          <SheetClose render={<Link href="/cart" />}>
            <span className="block rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground">
              Cart
            </span>
          </SheetClose>

          <div className="my-2 h-px bg-border" />

          {isLoading ? (
            <span className="px-3 py-2 text-sm text-muted-foreground">
              Loading...
            </span>
          ) : user ? (
            <>
              <SheetClose render={<Link href="/orders" />}>
                <span className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground">
                  <Package className="size-4" />
                  My Orders
                </span>
              </SheetClose>
              <button
                type="button"
                onClick={() => {
                  signOut();
                  setOpen(false);
                }}
                className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <LogOut className="size-4" />
                Sign Out
              </button>
            </>
          ) : (
            <SheetClose render={<Link href="/sign-in" />}>
              <span className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground">
                <LogIn className="size-4" />
                Sign In
              </span>
            </SheetClose>
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Header
// ---------------------------------------------------------------------------

export function StoreHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        {/* Mobile menu trigger */}
        <MobileMenu />

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold">
          Zaid&apos;s Store
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground h-8 px-3"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Desktop search */}
        <div className="hidden w-full max-w-xs md:block">
          <SearchForm />
        </div>

        {/* Cart */}
        <CartButton />

        {/* User menu (desktop) */}
        <div className="hidden md:block">
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
