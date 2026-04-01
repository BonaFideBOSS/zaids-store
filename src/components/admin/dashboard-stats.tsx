import { IndianRupee, Package, ShoppingCart, Users } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface DashboardStatsData {
  totalProducts: number;
  totalOrders: number;
  totalRevenue: string;
  totalCustomers: number;
}

const STAT_CARDS = [
  {
    key: "totalProducts",
    label: "Total Products",
    icon: Package,
    format: (value: string | number) => String(value),
  },
  {
    key: "totalOrders",
    label: "Total Orders",
    icon: ShoppingCart,
    format: (value: string | number) => String(value),
  },
  {
    key: "totalRevenue",
    label: "Total Revenue",
    icon: IndianRupee,
    format: (value: string | number) =>
      Number(value).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
      }),
  },
  {
    key: "totalCustomers",
    label: "Total Customers",
    icon: Users,
    format: (value: string | number) => String(value),
  },
] as const;

export function DashboardStats({ stats }: { stats: DashboardStatsData }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {STAT_CARDS.map((card) => (
        <Card key={card.key}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {card.label}
            </CardTitle>
            <card.icon className="size-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {card.format(stats[card.key])}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
