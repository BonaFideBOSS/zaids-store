"use client";

import { use } from "react";
import { OrderDetail } from "@/components/store/order-detail";

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <OrderDetail orderId={id} />
    </div>
  );
}
