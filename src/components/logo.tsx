import Image from "next/image";

export function Logo({ size = 34 }: { size?: number }) {
  return <Image src="/logo-mark.png" alt="" width={size} height={size} priority className="flex-none" />;
}
