import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { pageNumbers } from "@/lib/news/pagination";
import { cn } from "@/lib/utils";

const itemClass = "h-9 min-w-9 px-3";

function pageHref(page: number) {
  return page === 1 ? "/" : `/?page=${page}`;
}

type StepProps = {
  label: "Previous" | "Next";
  /** `null` when there is nowhere to go. */
  page: number | null;
};

function Step({ label, page }: StepProps) {
  const content = (
    <>
      {label === "Previous" && <ChevronLeft aria-hidden className="size-4" />}
      <span className="sr-only sm:not-sr-only">{label}</span>
      {label === "Next" && <ChevronRight aria-hidden className="size-4" />}
    </>
  );

  if (page === null) {
    return (
      <span
        aria-disabled="true"
        className={cn(
          buttonVariants({ variant: "text" }),
          itemClass,
          "cursor-default bg-disabled text-disabled-foreground hover:text-disabled-foreground",
        )}
      >
        {content}
      </span>
    );
  }

  return (
    <Link
      href={pageHref(page)}
      className={cn(buttonVariants({ variant: "outline" }), itemClass)}
    >
      {content}
    </Link>
  );
}

export function Pagination({
  page,
  totalPages,
}: {
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="mt-10">
      <ul className="flex flex-wrap items-center justify-center gap-2">
        <li>
          <Step label="Previous" page={page > 1 ? page - 1 : null} />
        </li>
        {pageNumbers(page, totalPages).map((number, index) => (
          <li key={number ?? `gap-${index}`}>
            {number === null ? (
              <span className="px-1 text-muted-foreground">…</span>
            ) : (
              <Link
                href={pageHref(number)}
                aria-label={`Page ${number}`}
                aria-current={number === page ? "page" : undefined}
                className={cn(
                  buttonVariants({
                    variant: number === page ? "primary" : "outline",
                  }),
                  itemClass,
                )}
              >
                {number}
              </Link>
            )}
          </li>
        ))}
        <li>
          <Step label="Next" page={page < totalPages ? page + 1 : null} />
        </li>
      </ul>
    </nav>
  );
}
