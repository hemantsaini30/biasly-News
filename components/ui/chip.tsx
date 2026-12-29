import { Plus } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Chip({
  className,
  children,
  type = "button",
  ...props
}: ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-7 shrink-0 cursor-pointer items-center gap-3.5 rounded-md bg-chip px-3.5 text-xs font-semibold whitespace-nowrap text-foreground transition-colors hover:bg-border/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link",
        className,
      )}
      {...props}
    >
      {children}
      <Plus aria-hidden className="size-3.5" />
    </button>
  );
}
