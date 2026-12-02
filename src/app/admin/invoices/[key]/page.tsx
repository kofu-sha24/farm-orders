import { InvoiceView } from "@/components/InvoiceView";

export default async function InvoicePage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return <InvoiceView invoiceKey={decodeURIComponent(key)} />;
}
