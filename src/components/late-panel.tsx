import type { Late } from "@/lib/alerts";
import { plural } from "@/lib/format";
import { CopyButton } from "./copy-button";
import { Panel } from "./ui";

/** Overdue work, with who can act on it. The app sends no messages, so the list can be copied into one. */
export function LatePanel({ items, title, people = true }: { items: Late[]; title: string; people?: boolean }) {
  if (!items.length) return null;
  const row = (l: Late) => (
    <li key={l.who + l.what} className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5 border-t border-rule py-3 text-[15px]">
      <span className="flex-1 basis-48">{people && <b className="block">{l.who}</b>}{l.what}: {l.about.join(", ")}</span>
      <span className="chip chip-warn">{plural(l.days, "day")} late</span>
    </li>
  );
  const text = `${title}\n${items.map((l) => `- ${l.who}: ${l.what.charAt(0).toLowerCase()}${l.what.slice(1)} (${l.about.join(", ")}), ${plural(l.days, "day")} late`).join("\n")}`;
  return (
    <Panel title="Overdue" aside={<span className="chip chip-warn">{items.length}</span>}>
      <ul>{items.slice(0, 4).map(row)}</ul>
      {items.length > 4 && <details><summary className="flex min-h-11 cursor-pointer items-center font-medium text-teal underline">Show {items.length - 4} more</summary><ul>{items.slice(4).map(row)}</ul></details>}
      <div className="mt-3"><CopyButton text={text} label="Copy as a reminder" /></div>
    </Panel>
  );
}
