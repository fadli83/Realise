"use client";

import { useState } from "react";
import { CATEGORIES, METRICS } from "@/lib/constants";

/** Category and metric go together: choosing a category offers two suggested metrics. */
export function MetricFields() {
  const [category, setCategory] = useState("functional");
  const [pick, setPick] = useState("0");
  const options = METRICS.filter((m) => m.category === category);
  const m = pick === "own" ? null : options[Number(pick)];
  const L = "label text-[16px] font-semibold", H = "text-[14px] font-normal text-mut";
  return (
    <div className="grid gap-5">
      <label className={L}>Category
        <select name="category" className="field font-normal" value={category} onChange={(e) => { setCategory(e.target.value); setPick("0"); }}>
          {CATEGORIES.filter(([k]) => k === "technical").map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          <optgroup label="Non-technical">
            {CATEGORIES.filter(([k]) => k !== "technical").map(([k, l]) => <option key={k} value={k}>{l.replace("Non-technical: ", "")}</option>)}
          </optgroup>
        </select>
      </label>
      <label className={L}>Which result should move?
        <select className="field font-normal" value={pick} onChange={(e) => setPick(e.target.value)}>
          {options.map((o, i) => <option key={o.name} value={i}>{o.name}, {o.unit}</option>)}
          <option value="own">Another result</option>
        </select>
        <span className={H}>{m ? `Suggested starting point. Usual source: ${m.source}` : "Use a result your team already records."}</span>
      </label>
      {m ? (
        <>
          <input type="hidden" name="metricName" value={m.name} /><input type="hidden" name="metricUnit" value={m.unit} />
          <input type="hidden" name="direction" value={m.lower ? "lower" : "higher"} />
        </>
      ) : (
        <div className="grid gap-5 sm:grid-cols-3">
          <label className={L}>Result<input name="metricName" className="field font-normal" placeholder="e.g. Retrieval time" /></label>
          <label className={L}>Unit<input name="metricUnit" className="field font-normal" placeholder="e.g. minutes" /></label>
          <label className={L}>Better when it is
            <select name="direction" className="field font-normal"><option value="lower">Lower</option><option value="higher">Higher</option></select>
          </label>
        </div>
      )}
    </div>
  );
}
