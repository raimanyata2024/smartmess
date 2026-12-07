import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { TransparencyBoard } from "@/components/transparency";

export default async function Page() {
  await requireUser(["warden"]);
  return (
    <div>
      <PageHeader eyebrow="Oversight" title="Mess Accounts" subtitle="Income, expenses and wastage — the same board every student sees." />
      <TransparencyBoard />
    </div>
  );
}
