import { AdminNav } from "@/components/AdminNav";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AdminNav />
      <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-5 print:max-w-none print:p-0">{children}</main>
    </>
  );
}
