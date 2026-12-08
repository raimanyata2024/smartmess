import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { TransparencyBoard } from "@/components/transparency";

export default async function Page() {
  await requireUser(["student"]);
  return (
    <div>
      <PageHeader
        eyebrow="Open books"
        title="Mess Accounts — Transparency Board"
        subtitle="Monthly income, expenses and food wastage of the mess, visible to every student."
      />
      <TransparencyBoard />
    </div>
  );
}
