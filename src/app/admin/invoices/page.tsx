import { InvoiceList } from "@/components/InvoiceList";

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month } = await searchParams;
  return <InvoiceList initialMonth={month ?? null} />;
}
