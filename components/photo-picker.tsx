"use client";

import { useMemo, useRef, useState } from "react";
import { ImagePlus, Sparkles, Upload } from "lucide-react";
import { Modal, useAction } from "./client-ui";
import { btn } from "./ui";
import { cn } from "@/lib/utils";
import { rankPhotos, type Photo } from "@/lib/image-library";
import { DishPhoto } from "./dish-photo";
import { setDishImageAction, uploadPhotoAction } from "@/app/actions";

/** Grid of library photos; `suggested` ones (matched by name) are listed first and marked. */
export function PhotoGrid({
  photos,
  selected,
  onSelect,
  matchName,
}: {
  photos: Photo[];
  selected?: string;
  onSelect: (url: string) => void;
  matchName?: string;
}) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const suggested = matchName ? rankPhotos(matchName, photos).map((r) => r.photo) : [];
    const rest = photos.filter((p) => !suggested.includes(p));
    const all = [...suggested, ...rest];
    const f = q.trim().toLowerCase();
    return all
      .filter((p) => !f || p.label.toLowerCase().includes(f) || p.tags.some((t) => t.includes(f)))
      .map((p) => ({ p, suggested: suggested.includes(p) }));
  }, [photos, matchName, q]);
  return (
    <div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search photos (biryani, tea, paneer…)" className="input mb-3" />
      <div className="grid max-h-72 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
        {list.map(({ p, suggested }) => (
          <button
            key={p.url}
            type="button"
            onClick={() => onSelect(p.url)}
            title={p.label}
            className={cn(
              "group relative aspect-square overflow-hidden rounded-xl border-2",
              selected === p.url ? "border-amber-400" : "border-transparent hover:border-slate-500",
            )}
          >
            <DishPhoto src={p.url} alt={p.label} sizes="160px" />
            <span className="absolute inset-x-0 bottom-0 truncate bg-slate-950/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              {p.label}
            </span>
            {suggested && (
              <span className="absolute right-1 top-1 rounded bg-amber-400 px-1 text-[9px] font-black text-slate-950">MATCH</span>
            )}
            {p.source === "upload" && (
              <span className="absolute left-1 top-1 rounded bg-emerald-500 px-1 text-[9px] font-black text-white">YOURS</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Uploads a dish photo (JPEG, PNG or WebP) with a live preview. */
export function UploadPhotoForm({ dishId, defaultLabel, onDone }: { dishId?: string; defaultLabel?: string; onDone?: () => void }) {
  const { pending, run } = useAction();
  const ref = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState("");
  return (
    <form
      ref={ref}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        run(
          () => uploadPhotoAction(fd),
          (ok) => {
            if (ok) {
              ref.current?.reset();
              setPreview("");
              onDone?.();
            }
          },
        );
      }}
      className="space-y-3 rounded-xl border border-dashed p-3"
    >
      <p className="flex items-center gap-2 text-sm font-bold">
        <Upload className="h-4 w-4 text-amber-500" /> Upload your own photo
      </p>
      {dishId && <input type="hidden" name="dishId" value={dishId} />}
      <div className="flex items-center gap-3">
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element -- local blob: preview of the upload; next/image cannot optimise it
          <img src={preview} alt="Preview of the selected photo" className="h-14 w-14 rounded-lg object-cover" />
        )}
        <input
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          aria-label="Photo file (JPEG, PNG or WebP)"
          className="text-xs"
          onChange={(e) => {
            const f = e.target.files?.[0];
            setPreview(f ? URL.createObjectURL(f) : "");
          }}
        />
      </div>
      <input
        name="label"
        defaultValue={defaultLabel}
        placeholder="What's in the photo? e.g. Rava Kesari"
        aria-label="Photo caption"
        className="input"
      />
      <p className="text-[11px] text-muted-foreground">
        JPG/PNG/WebP up to 3 MB. It&apos;s saved to the library, so future dishes with a similar name pick it automatically.
      </p>
      <button disabled={pending} className={cn(btn.dark, btn.sm)}>
        {pending ? "Uploading…" : "Upload"}
      </button>
    </form>
  );
}

/** Button on each dish in the library: pick another photo, upload one, or fall back to the emoji. */
export function DishPhotoButton({ dishId, name, current, photos }: { dishId: string; name: string; current?: string; photos: Photo[] }) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useAction();
  return (
    <>
      <button onClick={() => setOpen(true)} className="text-[11px] font-bold text-amber-500 hover:underline">
        <ImagePlus className="mr-1 inline h-3 w-3" />
        {current ? "Change photo" : "Add photo"}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Photo for ${name}`} wide>
        <PhotoGrid
          photos={photos}
          selected={current}
          matchName={name}
          onSelect={(url) =>
            run(
              () => setDishImageAction(dishId, url),
              (ok) => ok && setOpen(false),
            )
          }
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
          <UploadPhotoForm dishId={dishId} defaultLabel={name} onDone={() => setOpen(false)} />
          {current && (
            <button
              disabled={pending}
              onClick={() =>
                run(
                  () => setDishImageAction(dishId, null),
                  (ok) => ok && setOpen(false),
                )
              }
              className={cn(btn.ghost, btn.sm)}
            >
              Use emoji instead
            </button>
          )}
        </div>
      </Modal>
    </>
  );
}

/** Live preview inside the "Add dish" form: shows the auto-matched photo and lets the admin override it. */
export function AutoPhotoField({ name, photos }: { name: string; photos: Photo[] }) {
  const [picked, setPicked] = useState<string>("");
  const [browse, setBrowse] = useState(false);
  const auto = useMemo(() => rankPhotos(name, photos)[0]?.photo, [name, photos]);
  const shown = picked ? photos.find((p) => p.url === picked) : auto;
  return (
    <div className="col-span-2">
      <label className="label" htmlFor="f-image">
        Photo
      </label>
      <input id="f-image" type="hidden" name="image" value={picked} />
      <div className="flex items-center gap-3 rounded-xl border p-2">
        {shown ? (
          <DishPhoto src={shown.url} alt="" size={64} className="rounded-lg" />
        ) : (
          <div className="grid h-16 w-16 place-items-center rounded-lg bg-muted text-2xl">🍽️</div>
        )}
        <div className="flex-1 text-xs">
          {shown ? (
            <p className="font-bold">
              {picked ? (
                "Chosen: "
              ) : (
                <>
                  <Sparkles className="mr-1 inline h-3 w-3 text-amber-500" />
                  Auto-matched:{" "}
                </>
              )}
              {shown.label}
            </p>
          ) : (
            <p className="text-muted-foreground">
              {name ? "No matching photo — pick one or upload after saving." : "Type a dish name to auto-match a photo."}
            </p>
          )}
          <button type="button" onClick={() => setBrowse((v) => !v)} className="mt-1 font-bold text-amber-500 hover:underline">
            {browse ? "Hide library" : "Choose from library"}
          </button>
          {picked && (
            <button type="button" onClick={() => setPicked("")} className="ml-3 font-bold text-muted-foreground hover:underline">
              Back to auto
            </button>
          )}
        </div>
      </div>
      {browse && (
        <div className="mt-3">
          <PhotoGrid
            photos={photos}
            selected={shown?.url}
            matchName={name}
            onSelect={(u) => {
              setPicked(u);
              setBrowse(false);
            }}
          />
        </div>
      )}
    </div>
  );
}
