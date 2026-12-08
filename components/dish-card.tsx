import { DishArt, Badge } from "./ui";
import type { Dish, Slot } from "@/lib/types";
import { cap } from "@/lib/utils";

/** Dish photo, name, nutrition, rating and serving time, with an optional action slot. */
export function DishCard({
  dish,
  slot,
  time,
  rating,
  special,
  children,
}: {
  dish: Dish;
  slot: Slot;
  time: string;
  rating: number;
  special?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col overflow-hidden">
      <DishArt emoji={dish.emoji} veg={dish.veg} image={dish.image} alt={dish.name} className="aspect-[3/2] w-full rounded-none" />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2">
          <Badge tone={dish.veg ? "green" : "red"}>{dish.veg ? "Veg" : "Non-veg"}</Badge>
          <Badge tone="amber">{cap(slot)}</Badge>
          {special && <Badge tone="violet">Chef&apos;s special</Badge>}
          <span className="ml-auto text-xs font-bold text-amber-500">★ {rating}</span>
        </div>
        <h3 className="mt-2 font-bold leading-snug">{dish.name}</h3>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{dish.description}</p>
        <p className="mt-2 text-[11px] font-semibold text-muted-foreground">
          {dish.kcal} kcal • {dish.protein}g protein • {time}
        </p>
        {children && <div className="mt-3 border-t pt-3">{children}</div>}
      </div>
    </div>
  );
}
