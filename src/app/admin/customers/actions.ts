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

// ---------------------------------------------------------------------------
// Change user role
// ---------------------------------------------------------------------------

export async function changeUserRole(
  userId: string,
  newRole: string,
): Promise<{ success: boolean; error?: string }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session || session.user.role !== "admin") {
    return { success: false, error: "Unauthorized" };
  }

  // Prevent admin from demoting themselves
  if (session.user.id === userId) {
    return { success: false, error: "You cannot change your own role" };
  }

  const validRoles = ["user", "admin"];
  if (!validRoles.includes(newRole)) {
    return { success: false, error: `Invalid role: ${newRole}` };
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { role: newRole },
    });

    return { success: true };
  } catch {
    return { success: false, error: "Failed to change user role" };
  }
}

// ---------------------------------------------------------------------------
// Ban with expiry
// ---------------------------------------------------------------------------

export async function banUserWithExpiry(
  userId: string,
  reason?: string,
  expiresAt?: Date,
): Promise<{ success: boolean; error?: string }> {
  await requireAdmin();

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        banned: true,
        banReason: reason ?? "Banned by admin",
        banExpires: expiresAt ?? null,
      },
    });

    // Revoke all active sessions so the user is immediately signed out
    await prisma.session.deleteMany({ where: { userId } });

    return { success: true };
  } catch {
    return { success: false, error: "Failed to ban user" };
  }
}

// ---------------------------------------------------------------------------
// Get single customer detail
// ---------------------------------------------------------------------------

export interface CustomerDetail {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  banned: boolean;
  banReason: string | null;
  banExpires: string | null;
  createdAt: string;
  updatedAt: string;
  orderCount: number;
  totalSpent: string;
  orders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    total: string;
    createdAt: string;
  }>;
  sessions: Array<{
    id: string;
    ipAddress: string | null;
    userAgent: string | null;
    expiresAt: string;
  }>;
}

export async function getCustomerById(
  userId: string,
): Promise<{ customer: CustomerDetail | null; error?: string }> {
  await requireAdmin();

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        banned: true,
        banReason: true,
        banExpires: true,
        createdAt: true,
        updatedAt: true,
        orders: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            total: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        },
        sessions: {
          select: {
            id: true,
            ipAddress: true,
            userAgent: true,
            expiresAt: true,
          },
          orderBy: { expiresAt: "desc" },
        },
      },
    });

    if (!user) {
      return { customer: null, error: "Customer not found" };
    }

    const customer: CustomerDetail = {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      role: user.role,
      banned: user.banned,
      banReason: user.banReason,
      banExpires: user.banExpires?.toISOString() ?? null,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      orderCount: user.orders.length,
      totalSpent: user.orders
        .reduce((sum, o) => sum + Number(o.total), 0)
        .toString(),
      orders: user.orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        total: Number(o.total).toString(),
        createdAt: o.createdAt.toISOString(),
      })),
      sessions: user.sessions.map((s) => ({
        id: s.id,
        ipAddress: s.ipAddress,
        userAgent: s.userAgent,
        expiresAt: s.expiresAt.toISOString(),
      })),
    };

    return { customer };
  } catch {
    return { customer: null, error: "Failed to fetch customer" };
  }
}
