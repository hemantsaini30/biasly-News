import { cn } from "@/lib/utils";

/** Shared with the loaded page so the columns do not move when it arrives. */
export const articleGridClass =
  "grid gap-y-10 lg:grid-cols-[minmax(0,1fr)_23.75rem] lg:grid-rows-[auto_1fr] lg:gap-x-12";

function Block({ className }: { className?: string }) {
  return <div className={cn("rounded-md bg-secondary", className)} />;
}

function SideCardSkeleton() {
  return (
    <div className="rounded-md border p-6">
      <Block className="h-7 w-40" />
      <Block className="mt-6 h-9 w-32" />
      <div className="mt-6 flex flex-col gap-4">
        <Block className="h-4 w-full" />
        <Block className="h-4 w-full" />
        <Block className="h-4 w-2/3" />
      </div>
      <Block className="mt-6 h-11 w-full" />
    </div>
  );
}

export function ArticleSkeleton() {
  return (
    <div role="status" className={articleGridClass}>
      <span className="sr-only">Loading article</span>

      <div className="min-w-0 lg:pt-3">
        <Block className="h-5.5 w-44" />
        <div className="mt-2 flex h-23.5 flex-col justify-center gap-3">
          <Block className="h-9 w-full max-w-138" />
          <Block className="h-9 w-full max-w-180" />
        </div>
        <Block className="mt-3 h-8 w-64 max-w-full" />
        <Block className="mt-5 aspect-[528/281] w-full" />
        <div className="mt-6 flex flex-col gap-4">
          <Block className="h-4 w-full" />
          <Block className="h-4 w-full" />
          <Block className="h-4 w-full" />
          <Block className="h-4 w-3/4" />
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <SideCardSkeleton />
        <SideCardSkeleton />
      </div>
    </div>
  );
}
