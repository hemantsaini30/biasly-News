import { Menu } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { TopBar } from "@/components/layout/top-bar";
import { TopicBar } from "@/components/layout/topic-bar";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

const focusRing =
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

// Only Home has a page. The other items are shown but not linked.
function MainNav({ className }: { className?: string }) {
  return (
    <nav aria-label="Main" className={className}>
      <ul className="flex h-full items-stretch gap-8 text-[0.9375rem] font-medium whitespace-nowrap">
        <li className="relative flex items-center">
          <Link href="/" aria-current="page" className={focusRing}>
            Home
          </Link>
          <span
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-0.5 bg-foreground"
          />
        </li>
        <li className="flex items-center">
          <span className="relative">
            For You
            <span
              aria-hidden
              className="absolute -top-0.5 -right-2 size-1.5 rounded-full bg-bias-left"
            />
          </span>
        </li>
        <li className="flex items-center">Local</li>
        <li className="flex items-center">Blindspot</li>
      </ul>
    </nav>
  );
}

const actionSize = "h-10 text-body lg:h-12";

export function SiteHeader() {
  return (
    <header>
      <TopBar />

      <div className="border-b">
        <Container className="flex h-20 items-center gap-4 lg:gap-6">
          <button
            type="button"
            aria-label="Open menu"
            className={cn("cursor-pointer", focusRing)}
          >
            <Menu aria-hidden className="size-6" />
          </button>
          <Link href="/" aria-label="biasly News home" className={focusRing}>
            <Logo />
          </Link>
          <MainNav className="ml-3 hidden self-stretch lg:block" />
          <div className="ml-auto flex gap-3">
            <Button className={cn(actionSize, "hidden w-35 sm:inline-flex")}>
              Subscribe
            </Button>
            <Button variant="outline" className={cn(actionSize, "lg:w-32")}>
              Login
            </Button>
          </div>
        </Container>
        {/* Small screens: the links get their own row. */}
        <Container className="overflow-x-auto lg:hidden">
          <MainNav className="h-11" />
        </Container>
      </div>

      <TopicBar />
    </header>
  );
}
