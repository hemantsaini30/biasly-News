import { cn } from "@/lib/utils";

const sizes = {
  sm: "text-[2rem]",
  lg: "text-[4rem]",
} as const;

type LogoProps = {
  size?: keyof typeof sizes;
  inverse?: boolean;
  showTagline?: boolean;
  className?: string;
};

export function Logo({
  size = "sm",
  inverse = false,
  showTagline = false,
  className,
}: LogoProps) {
  return (
    <div className={cn("inline-flex flex-col items-center gap-4", className)}>
      <div
        className={cn(
          "flex flex-col items-end",
          sizes[size],
          // Must follow the size: tailwind-merge drops an earlier leading class.
          "leading-none",
          inverse ? "text-background" : "text-foreground",
        )}
      >
        <span className="font-bold tracking-tight">biasly</span>
        <span
          className={cn(
            "text-[0.4em] font-semibold",
            inverse ? "text-background" : "text-muted-foreground",
          )}
        >
          News
        </span>
      </div>
      {showTagline && (
        <p
          className={cn(
            "max-w-56 text-center text-body-lg",
            inverse ? "text-background" : "text-foreground",
          )}
        >
          Balanced news coverage, powered by AI.
        </p>
      )}
    </div>
  );
}
