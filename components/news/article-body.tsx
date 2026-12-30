"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { type ReactNode, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ArticleBodyProps = {
  /** The paragraphs. */
  children: ReactNode;
  /** Clips the text behind "Read more". Leave off for short articles. */
  collapsible: boolean;
};

const bodyClass =
  "flex flex-col gap-6 text-body-lg sm:text-[1.125rem] sm:leading-[1.55]";

export function ArticleBody({ children, collapsible }: ArticleBodyProps) {
  const [expanded, setExpanded] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const bodyId = useId();

  if (!collapsible) return <div className={bodyClass}>{children}</div>;

  function toggle() {
    // Collapsing from far down would otherwise leave the reader below the text.
    if (expanded && bodyRef.current!.getBoundingClientRect().top < 0) {
      bodyRef.current!.scrollIntoView();
    }
    setExpanded(!expanded);
  }

  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <div>
      <div
        ref={bodyRef}
        id={bodyId}
        className={cn(
          "scroll-mt-6",
          bodyClass,
          !expanded &&
            "max-h-80 overflow-hidden mask-b-from-[calc(100%-6rem)] lg:max-h-120",
        )}
      >
        {children}
      </div>
      <div className="mt-4 flex justify-center">
        <Button
          variant="outline"
          className="h-11"
          aria-expanded={expanded}
          aria-controls={bodyId}
          onClick={toggle}
        >
          {expanded ? "Show less" : "Read more"}
          <Chevron aria-hidden className="size-4" />
        </Button>
      </div>
    </div>
  );
}
