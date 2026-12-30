import { HOME_PAGE_SIZE } from "@/lib/news/pagination";

/** Shared by the feed and its skeleton so nothing moves when cards arrive. */
export const newsGridClass = "mt-5 grid gap-7 sm:grid-cols-2 lg:grid-cols-3";

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-md border">
      <div className="aspect-[295/165] w-full bg-secondary" />
      <div className="flex flex-col gap-3 px-4 pt-4 pb-3.5">
        <div className="h-4 w-1/2 rounded-md bg-secondary" />
        <div className="h-5 w-full rounded-md bg-secondary" />
        <div className="h-5 w-3/4 rounded-md bg-secondary" />
        <div className="mt-3 h-2 w-full rounded-md bg-secondary" />
        <div className="mt-3 h-4 w-2/3 rounded-md bg-secondary" />
      </div>
    </div>
  );
}

export function NewsGridSkeleton() {
  return (
    <div role="status" className={newsGridClass}>
      <span className="sr-only">Loading news</span>
      {Array.from({ length: HOME_PAGE_SIZE }, (_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  );
}
