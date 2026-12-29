import { ChevronDown, Globe } from "lucide-react";
import { cacheLife } from "next/cache";
import { Container } from "@/components/ui/container";

// Cached so the current date can be part of the prerendered page.
async function Today() {
  "use cache";
  cacheLife("hours");

  const now = new Date();
  const label = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(now);

  return <time dateTime={now.toISOString().slice(0, 10)}>{label}</time>;
}

function Divider() {
  return <span aria-hidden className="h-4 w-px bg-background/20" />;
}

// None of these controls has a behavior yet.
export function TopBar() {
  return (
    <div className="bg-primary text-xs text-primary-foreground">
      <Container className="flex h-10 items-center justify-between gap-4">
        <div className="hidden items-center gap-5 lg:flex">
          <span>Browser Extension</span>
          <Divider />
          <p className="flex gap-3">
            <span>
              Theme: <strong className="font-bold">Light</strong>
            </span>
            <span>Dark</span>
            <span>Auto</span>
          </p>
        </div>
        <div className="flex flex-1 items-center justify-between gap-4 lg:flex-none lg:justify-end">
          <Today />
          <Divider />
          <span className="hidden lg:inline">Set Location</span>
          <span className="inline-flex items-center gap-2">
            <Globe aria-hidden className="size-3.5" />
            <span>
              <span className="hidden sm:inline">International </span>Edition
            </span>
            <ChevronDown aria-hidden className="size-3.5" />
          </span>
        </div>
      </Container>
    </div>
  );
}
