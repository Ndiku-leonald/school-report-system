import Image from "next/image";

import crest from "../../../public/images/school/crest.png";
import { cn } from "@/lib/utils/cn";

export const SCHOOL_NAME = "St. Gerald's Academy";
export const SCHOOL_PLACE = "Matugga";
export const SCHOOL_WEBSITE = "https://stgacademy.ac.ug/";

type SchoolCrestProps = {
  className?: string;
  size?: number;
};

/** The official school crest, used as the logo across every interface. */
export function SchoolCrest({ className, size = 40 }: SchoolCrestProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-sm ring-1 ring-black/5",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <Image
        src={crest}
        alt=""
        width={size - 8}
        height={size - 8}
        className="h-auto w-full object-contain"
        priority
      />
    </span>
  );
}

type SchoolWordmarkProps = {
  className?: string;
  tone?: "dark" | "light";
  subtitle?: string;
};

export function SchoolWordmark({
  className,
  tone = "dark",
  subtitle = `${SCHOOL_PLACE} · Results & Reports`,
}: SchoolWordmarkProps) {
  return (
    <span className={cn("flex min-w-0 items-center gap-3", className)}>
      <SchoolCrest />
      <span className="min-w-0 leading-tight">
        <span
          className={cn(
            "block truncate text-sm font-extrabold tracking-tight",
            tone === "light" ? "text-white" : "text-foreground",
          )}
        >
          {SCHOOL_NAME}
        </span>
        <span
          className={cn(
            "block truncate text-[11px] font-semibold tracking-wide uppercase",
            tone === "light" ? "text-white/70" : "text-muted-foreground",
          )}
        >
          {subtitle}
        </span>
      </span>
    </span>
  );
}
