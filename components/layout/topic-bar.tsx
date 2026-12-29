"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Chip } from "@/components/ui/chip";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

const topics = [
  "World Cup",
  "IPL",
  "Social Media",
  "Business & Markets",
  "Health & Medicine",
  "Soccer",
  "Artificial Intelligence",
  "Arsenal FC",
  "Extreme Weather and Disasters",
];

const arrow =
  "absolute top-1/2 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-link";

export function TopicBar() {
  const listRef = useRef<HTMLUListElement>(null);
  const [canScroll, setCanScroll] = useState({ back: false, forward: false });

  function updateArrows() {
    const list = listRef.current;
    if (!list) return;

    setCanScroll({
      back: list.scrollLeft > 1,
      forward: list.scrollLeft + list.clientWidth < list.scrollWidth - 1,
    });
  }

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    // Also fires once when observation starts.
    const observer = new ResizeObserver(updateArrows);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  function scrollByPage(direction: 1 | -1) {
    const list = listRef.current;
    list?.scrollBy({
      left: direction * list.clientWidth * 0.6,
      behavior: "smooth",
    });
  }

  return (
    <nav aria-label="Topics" className="border-b">
      <Container className="relative flex h-15.5 items-center">
        {canScroll.back && (
          <button
            type="button"
            aria-label="Scroll topics back"
            onClick={() => scrollByPage(-1)}
            className={cn(arrow, "left-0")}
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>
        )}
        {/* The padding keeps focus outlines from being clipped. */}
        <ul
          ref={listRef}
          onScroll={updateArrows}
          className="-mx-1 flex w-full gap-2.5 overflow-x-auto px-1 py-1 [scrollbar-width:none]"
        >
          {topics.map((topic) => (
            <li key={topic} className="flex">
              <Chip>{topic}</Chip>
            </li>
          ))}
        </ul>
        {canScroll.forward && (
          <button
            type="button"
            aria-label="Scroll topics forward"
            onClick={() => scrollByPage(1)}
            className={cn(arrow, "right-0")}
          >
            <ChevronRight aria-hidden className="size-5" />
          </button>
        )}
      </Container>
    </nav>
  );
}
