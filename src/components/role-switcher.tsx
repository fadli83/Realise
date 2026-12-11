"use client";

import { useTransition } from "react";
import { switchUser } from "@/app/actions";

type U = { id: string; name: string; role: string };
const GROUPS: [string, string][] = [["employee", "Employees"], ["manager", "Managers"], ["admin", "L&D admin"]];

export function RoleSwitcher({ users, currentId }: { users: U[]; currentId: string }) {
  const [pending, start] = useTransition();
  return (
    <label className="ml-auto flex items-center gap-2 text-[13px] text-mut md:ml-0">
      <span className="hidden sm:inline">Viewing as</span>
      <select
        aria-label="Viewing as"
        className="field !min-h-10 !w-auto !py-1.5 pr-8 text-ink"
        value={currentId}
        disabled={pending}
        onChange={(e) => start(() => switchUser(e.target.value))}
      >
        {GROUPS.map(([role, label]) => (
          <optgroup key={role} label={label}>
            {users.filter((u) => u.role === role).map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
