import { LEVELS } from "@/lib/constants";

export function SkillLadder({ level }: { level: number }) {
  return (
    <div>
      <div className="mt-9 mb-2.5 flex h-60 items-end gap-1.5" role="img" aria-label={`Progress: step ${level} of 5`}>
        {[1, 2, 3, 4, 5].map((i) => {
          const done = i <= level, next = i === level + 1;
          return (
            <div
              key={i}
              style={{ height: `${20 + i * 16}%` }}
              className={`relative flex flex-1 flex-col justify-end rounded-t-md rounded-b-sm px-1.5 py-2 sm:px-2 transition-[height] duration-500 ${
                done
                  ? "bg-gradient-to-b from-teal to-teal-deep text-on-teal"
                  : next
                    ? "bg-[repeating-linear-gradient(135deg,var(--teal-soft)_0_7px,transparent_7px_13px)] outline-[1.5px] -outline-offset-[1.5px] outline-dashed outline-teal"
                    : "bg-teal-soft"
              }`}
            >
              {i === level && (
                <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-2 py-0.5 text-[11px] text-bg sm:text-xs">
                  You are here
                </span>
              )}
              <b className="font-serif text-[24px] font-normal leading-none">{i}</b>
              <span className="mt-1 hidden text-xs leading-tight sm:block">{LEVELS[i]}</span>
            </div>
          );
        })}
      </div>
      <div className="meter"><i style={{ width: `${level * 20}%` }} /></div>
      <p className="mt-2 text-[13.5px]">
        Step <b>{level}</b> of 5{level > 0 && <> · <b>{LEVELS[level]}</b></>}
        {level < 5 ? <> · Next: <b>{LEVELS[level + 1]}</b></> : " · You have reached the top"}
      </p>
    </div>
  );
}
