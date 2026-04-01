"use server";

import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CustomerRow {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  banned: boolean;
  banReason: string | null;
  orderCount: number;
  totalSpent: string;
  createdAt: string;
}

export interface GetCustomersResult {
  customers: CustomerRow[];
  total: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Verify the caller is an authenticated admin. Throws on failure. */
async function requireAdmin(): Promise<void> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session || session.user.role !== "admin") {
    throw new Error("Unauthorized");
  }
}

// ---------------------------------------------------------------------------
// Fetch customers
// ---------------------------------------------------------------------------

export async function getCustomers(params: {
  search?: string;
  role?: string;
}): Promise<GetCustomersResult> {
  await requireAdmin();

  const { search, role } = params;

  // Build Prisma where clause
  const where: Record<string, unknown> = {};

  if (search && search.trim().length > 0) {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { email: { contains: term, mode: "insensitive" } },
    ];
  }

  if (role && role !== "all") {
    where.role = role;
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        banned: true,
        banReason: true,
        createdAt: true,
        _count: { select: { orders: true } },
        orders: {
          select: { total: true },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  const customers: CustomerRow[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.image,
    role: u.role,
    banned: u.banned,
    banReason: u.banReason,
    orderCount: u._count.orders,
    totalSpent: u.orders
      .reduce((sum, o) => sum + Number(o.total), 0)
      .toString(),
    createdAt: u.createdAt.toISOString(),
  }));

  return { customers, total };
}

// ---------------------------------------------------------------------------
// Ban / Unban
// ---------------------------------------------------------------------------

export async function banUser(
  userId: string,
  reason?: string,
): Promise<{ success: boolean; error?: string }> {
  await requireAdmin();

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        banned: true,
        banReason: reason ?? "Banned by admin",
      },
    });

    // Revoke all active sessions so the user is immediately signed out
    await prisma.session.deleteMany({ where: { userId } });

    return { success: true };
  } catch {
    return { success: false, error: "Failed to ban user" };
  }
}

export async function unbanUser(
  userId: string,
): Promise<{ success: boolean; error?: string }> {
  await requireAdmin();

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        banned: false,
        banReason: null,
        banExpires: null,
      },
    });

    return { success: true };
  } catch {
    return { success: false, error: "Failed to unban user" };
  }
}
