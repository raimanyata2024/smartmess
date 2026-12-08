import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { allPhotos, avgRating } from "@/lib/logic";
import { DishPhotoButton, UploadPhotoForm } from "@/components/photo-picker";
import { DishPhoto } from "@/components/dish-photo";
import { addDays, prettyDate, today } from "@/lib/time";
import { Card, CardHeader, PageHeader, Badge } from "@/components/ui";
import { AddDishButton, MenuCell } from "@/components/admin";
import { SLOTS } from "@/lib/types";
import { cap } from "@/lib/utils";

export default async function Menus() {
  await requireUser(["admin"]);
  const d = db();
  const t = today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i));
  const photos = allPhotos();
  const dishes = d.dishes.map((x) => ({ id: x.id, name: x.name, emoji: x.emoji }));
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Menu planning"
        title="7-Day Rolling Menu"
        subtitle="Change any slot — all students get a notification instantly."
        right={<AddDishButton photos={photos} />}
      />
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead className="border-b bg-muted/40">
            <tr>
              <th className="table-head">Day</th>
              {SLOTS.map((s) => (
                <th key={s} className="table-head">
                  {cap(s)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {days.map((day) => (
              <tr key={day}>
                <td className="table-cell whitespace-nowrap font-bold">
                  {prettyDate(day)}
                  {day === t && (
                    <Badge tone="amber" className="ml-2">
                      Today
                    </Badge>
                  )}
                </td>
                {SLOTS.map((s) => {
                  const m = d.menu.find((x) => x.date === day && x.slot === s);
                  return (
                    <td key={s} className="table-cell align-top">
                      <MenuCell date={day} slot={s} dishId={m?.dishId ?? dishes[0].id} special={!!m?.special} dishes={dishes} />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card>
        <CardHeader title={`Dish library (${d.dishes.length})`} subtitle="Ratings from verified diners" />
        <div className="grid gap-3 p-5 pt-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {d.dishes.map((x) => (
            <div key={x.id} className="flex items-center gap-3 rounded-xl border p-3">
              {x.image ? <DishPhoto src={x.image} alt="" size={48} className="rounded-lg" /> : <span className="text-3xl">{x.emoji}</span>}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{x.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {x.veg ? "Veg" : "Non-veg"} • {x.kcal} kcal • ★ {avgRating(x.id)}
                </p>
                <DishPhotoButton dishId={x.id} name={x.name} current={x.image} photos={photos} />
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <CardHeader
          title={`Photo library (${photos.length})`}
          subtitle="New dishes automatically get the best-matching photo by name. Upload your own to grow the library."
        />
        <div className="grid gap-5 p-5 pt-1 lg:grid-cols-[1fr_320px]">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-7">
            {photos.map((p) => (
              <figure key={p.url} className="relative overflow-hidden rounded-xl border" title={p.tags.join(", ")}>
                <div className="relative aspect-square w-full">
                  <DishPhoto src={p.url} alt={p.label} sizes="160px" />
                </div>
                <figcaption className="truncate px-1.5 py-1 text-[10px] font-semibold">{p.label}</figcaption>
                {p.source === "upload" && (
                  <span className="absolute left-1 top-1 rounded bg-emerald-500 px-1 text-[9px] font-black text-white">YOURS</span>
                )}
              </figure>
            ))}
          </div>
          <UploadPhotoForm />
        </div>
      </Card>
    </div>
  );
}
