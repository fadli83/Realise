export function Logo({ size = 26 }: { size?: number }) {
  const bars = [17, 13, 9, 5, 1];
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden="true" className="flex-none">
      {bars.map((y, i) => (
        <rect key={i} x={1 + i * 5} y={y} width={4} height={25 - y} rx={1} fill={i === 4 ? "var(--teal-deep)" : "var(--teal)"} opacity={[0.35, 0.55, 0.75, 1, 1][i]} />
      ))}
    </svg>
  );
}
