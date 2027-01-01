"use client";

import { useTransition } from "react";
import { chooseIntervention } from "@/app/actions";

export function InterventionPicker({ list, current }: { list: { id: string; title: string }[]; current: string }) {
  const [pending, start] = useTransition();
  return (
    <label className="label w-full max-w-xl text-[14px] text-mut print:hidden">
      Selected intervention
      <select className="field font-semibold text-ink" value={current} disabled={pending} onChange={(e) => { const id = e.target.value; start(() => chooseIntervention(id)); }}>
        {list.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
      </select>
    </label>
  );
}
