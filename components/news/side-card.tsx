import { Info } from "lucide-react";
import { type ReactNode, useId } from "react";

type SideCardProps = {
  title: string;
  children: ReactNode;
};

export function SideCard({ title, children }: SideCardProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="rounded-md border p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 id={titleId} className="text-[1.375rem] leading-tight font-bold">
          {title}
        </h2>
        <Info aria-hidden className="size-5 shrink-0" />
      </div>
      {children}
    </section>
  );
}

/** A label on the left, its value, and anything extra pushed to the right. */
export function SideRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-12.5 items-center gap-3 border-b text-body">
      <dt className="w-24 shrink-0">{label}</dt>
      <dd className="flex flex-1 items-center justify-between gap-3">
        {children}
      </dd>
    </div>
  );
}
