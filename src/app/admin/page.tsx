import {
  DashboardStats,
  type DashboardStatsData,
} from "@/components/admin/dashboard-stats";
import { prisma } from "@/lib/prisma";

async function getDashboardStats(): Promise<DashboardStatsData> {
  const [totalProducts, totalOrders, revenueAgg, totalCustomers] =
    await Promise.all([
      prisma.product.count(),
      prisma.order.count(),
      prisma.order.aggregate({ _sum: { total: true } }),
      prisma.user.count({ where: { role: { not: "admin" } } }),
    ]);

  return {
    totalProducts,
    totalOrders,
    totalRevenue: revenueAgg._sum.total?.toString() ?? "0",
    totalCustomers,
  };
}

export default async function AdminDashboardPage() {
  const stats = await getDashboardStats();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your store&apos;s performance.
        </p>
      </div>

      <DashboardStats stats={stats} />
    </div>
  );
}
