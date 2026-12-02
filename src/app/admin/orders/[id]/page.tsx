import { OrderDetail } from "@/components/OrderDetail";

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { id } = await params;
  const { created } = await searchParams;
  return <OrderDetail id={id} created={created === "1"} />;
}
