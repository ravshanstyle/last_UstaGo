import Image from "next/image";

import { cn } from "@/lib/utils";

export function Avatar({
  src,
  fallback,
  size = 40,
  className,
}: {
  src?: string | null;
  fallback: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 font-semibold text-brand-800",
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.36) }}
    >
      {src ? (
        // Ixtiyoriy tashqi host'lar uchun oddiy img — next/image remotePatterns talab qiladi.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={size} height={size} className="h-full w-full object-cover" />
      ) : (
        fallback
      )}
    </span>
  );
}

export { Image };
