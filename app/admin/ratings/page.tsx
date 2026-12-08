import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { prettyDate } from "@/lib/time";
import { Badge, Card, CardHeader, PageHeader, StatCard } from "@/components/ui";
import { SimpleBar } from "@/components/charts";
import { Stars } from "@/components/client-ui";

export default async function Ratings() {
  await requireUser(["admin"]);
  const d = db();
  const by = d.dishes
    .map((x) => {
      const r = d.ratings.filter((y) => y.dishId === x.id);
      return { dish: x, n: r.length, avg: r.length ? +(r.reduce((s, y) => s + y.stars, 0) / r.length).toFixed(2) : 0 };
    })
    .filter((x) => x.n)
    .sort((a, b) => a.avg - b.avg);
  const all = d.ratings.length ? (d.ratings.reduce((s, r) => s + r.stars, 0) / d.ratings.length).toFixed(2) : "—";
  const comments = [...d.ratings]
    .filter((r) => r.comment)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 20);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Quality"
        title="Ratings & Feedback"
        subtitle="Only students whose pass was scanned for a meal can rate it, so every rating is verified."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Overall rating" value={`${all} ★`} />
        <StatCard label="Reviews" value={d.ratings.length} tone="violet" />
        <StatCard
          label="Dishes below 3.2★"
          value={by.filter((x) => x.avg < 3.2).length}
          tone="red"
          sub={by
            .filter((x) => x.avg < 3.2)
            .map((x) => x.dish.name)
            .join(", ")}
        />
      </div>
      <Card>
        <CardHeader title="Average rating by dish" subtitle="Lowest first" />
        <div className="px-2 pb-4">
          <SimpleBar
            data={by.map((x) => ({
              dish: x.dish.name.split(" ").slice(0, 2).join(" "),
              avg: x.avg,
              fill: x.avg < 3.2 ? "#f43f5e" : x.avg < 4 ? "#fbbf24" : "#10b981",
            }))}
            x="dish"
            y="avg"
            yMax={5}
            height={300}
            name="Avg ★"
          />
        </div>
      </Card>
      <Card>
        <CardHeader title="Latest comments" />
        <div className="grid gap-3 p-5 pt-1 md:grid-cols-2">
          {comments.map((r) => (
            <div key={r.id} className="rounded-xl border p-3">
              <div className="flex items-center justify-between">
                <Stars value={r.stars} size={14} />
                <Badge>{r.slot}</Badge>
              </div>
              <p className="mt-1 text-sm font-semibold">{d.dishes.find((x) => x.id === r.dishId)?.name}</p>
              <p className="text-sm italic text-muted-foreground">“{r.comment}”</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {d.users.find((u) => u.id === r.userId)?.name} • {prettyDate(r.date)}
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
