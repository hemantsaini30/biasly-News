import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Visual only: there is no form, so nothing is submitted or stored.
export function NewsletterBanner({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="newsletter"
      className={cn(
        "flex flex-col gap-5 rounded-md border px-6 py-6 sm:px-9 lg:min-h-30.5 lg:flex-row lg:items-center lg:justify-between",
        className,
      )}
    >
      <div>
        <h2 id="newsletter" className="text-[1.25rem] leading-tight font-bold">
          Stay Informed. Stay Balanced.
        </h2>
        <p className="mt-2 text-body text-muted-foreground">
          Get the top stories and bias analysis delivered to your inbox.
        </p>
      </div>
      <div className="flex flex-col gap-4 sm:flex-row">
        <input
          type="email"
          aria-label="Email address"
          placeholder="Enter your email"
          autoComplete="email"
          className="h-13 w-full rounded-sm border bg-transparent px-4 text-body placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link sm:w-83"
        />
        <Button className="h-13 text-body sm:w-48">Subscribe</Button>
      </div>
    </section>
  );
}
