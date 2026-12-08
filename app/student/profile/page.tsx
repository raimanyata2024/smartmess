import { requireUser } from "@/lib/auth";
import { hasActivePlan } from "@/lib/logic";
import { Card, CardHeader, PageHeader, Badge } from "@/components/ui";
import { PasswordForm, ProfileForm } from "@/components/profile-forms";

export default async function Profile() {
  const u = await requireUser(["student"]);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title="Profile & Settings" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6">
          <div className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-emerald-500 text-2xl font-black text-slate-950">
            {u.name
              .split(" ")
              .map((p) => p[0])
              .slice(0, 2)
              .join("")}
          </div>
          <h2 className="mt-4 text-xl font-black">{u.name}</h2>
          <p className="text-sm text-muted-foreground">{u.email}</p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Roll no.</dt>
              <dd className="font-bold">{u.rollNo}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Hostel</dt>
              <dd className="font-bold">
                {u.hostel} • {u.room}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Plan</dt>
              <dd>
                <Badge tone={hasActivePlan(u) ? "blue" : "amber"}>{hasActivePlan(u) ? "Monthly" : "Pay per meal"}</Badge>
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Standing</dt>
              <dd>
                <Badge tone="green">Good</Badge>
              </dd>
            </div>
          </dl>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Edit profile" />
          <div className="px-5 pb-5">
            <ProfileForm student name={u.name} phone={u.phone ?? ""} hostel={u.hostel ?? ""} room={u.room ?? ""} diet={u.diet} />
          </div>
          <CardHeader title="Change password" />
          <div className="px-5 pb-5">
            <PasswordForm />
          </div>
        </Card>
      </div>
    </div>
  );
}
