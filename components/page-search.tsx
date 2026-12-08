"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

/** Jump to a page by typing part of its name. */
export function PageSearch({ items }: { items: { href: string; label: string }[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      className="relative hidden max-w-md flex-1 md:block"
      onSubmit={(e) => {
        e.preventDefault();
        const hit = items.find((i) => i.label.toLowerCase().includes(q.toLowerCase()));
        if (hit) router.push(hit.href);
      }}
    >
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        list="nav-search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search pages (menu, complaints, wallet…)"
        aria-label="Search pages"
        className="input !rounded-xl !py-2 pl-9"
      />
      <datalist id="nav-search">
        {items.map((i) => (
          <option key={i.href} value={i.label} />
        ))}
      </datalist>
    </form>
  );
}
