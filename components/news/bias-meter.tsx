import { cn } from "@/lib/utils";

const sizes = {
  sm: "h-5",
  md: "h-6.5",
  lg: "h-7.5",
} as const;

type BiasMeterProps = {
  /** Percentages from 0 to 100. */
  left: number;
  center: number;
  right: number;
  size?: keyof typeof sizes;
  showScale?: boolean;
  /** Shortens "Left" to "L" and separates the segments, as on news cards. */
  compact?: boolean;
  className?: string;
};

function toPercentage(value: number) {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
}

export function BiasMeter({
  left,
  center,
  right,
  size = "md",
  showScale = false,
  compact = false,
  className,
}: BiasMeterProps) {
  const segments = [
    {
      name: "Left",
      label: compact ? "L" : "Left",
      // Each name appears only once its segment is wide enough to hold it.
      labelClass: compact
        ? "hidden @min-[2.25rem]:inline"
        : "hidden @min-[4.5rem]:inline",
      value: toPercentage(left),
      color: "bg-bias-left text-background",
    },
    {
      name: "Center",
      label: "Center",
      labelClass: "hidden @min-[4.5rem]:inline",
      value: toPercentage(center),
      color: "bg-bias-center text-foreground",
    },
    {
      name: "Right",
      label: "Right",
      labelClass: compact
        ? "hidden @min-[4rem]:inline"
        : "hidden @min-[4.5rem]:inline",
      value: toPercentage(right),
      color: "bg-bias-right text-background",
    },
  ];

  const description = segments
    .map((segment) => `${segment.name} ${Math.round(segment.value)}%`)
    .join(", ");

  return (
    <div className={cn("w-full", className)}>
      <div
        role="img"
        aria-label={`AI-estimated political framing: ${description}`}
        className={cn(
          "flex w-full overflow-hidden rounded-sm",
          // The border keeps the near-white center visible on white.
          compact ? "gap-1" : "border bg-secondary",
          sizes[size],
        )}
      >
        {segments
          .filter((segment) => segment.value > 0)
          .map((segment) => (
            // Each segment is a container, so its label adapts to its own width.
            <div
              key={segment.name}
              style={{ flexGrow: segment.value }}
              className={cn(
                "@container flex min-w-0 basis-0 items-center justify-center overflow-hidden font-semibold whitespace-nowrap",
                compact || size === "lg" ? "text-xs" : "text-caption",
                segment.color,
              )}
            >
              <span
                className={cn(
                  "hidden",
                  compact ? "@min-[1.625rem]:inline" : "@min-[2rem]:inline",
                )}
              >
                <span
                  className={cn(
                    segment.labelClass,
                    compact && segment.name === "Center" && "font-normal",
                  )}
                >
                  {segment.label}{" "}
                </span>
                {Math.round(segment.value)}%
              </span>
            </div>
          ))}
      </div>
      {showScale && (
        <div
          aria-hidden
          className="mt-2 flex justify-between text-caption text-muted-foreground"
        >
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      )}
    </div>
  );
}
