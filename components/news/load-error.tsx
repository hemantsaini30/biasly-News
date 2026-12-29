"use client";

import { catchError, type ErrorInfo } from "next/error";
import { Button } from "@/components/ui/button";

type LoadErrorProps = {
  retry: () => void;
  className?: string;
};

/** Never shows the error itself, which may hold database details. */
export function LoadError({ retry, className }: LoadErrorProps) {
  return (
    <div role="alert" className={className}>
      <p className="text-body text-muted-foreground">
        We couldn’t load this page. Please try again.
      </p>
      <Button variant="outline" className="mt-3 h-9" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

function Fallback(props: { className?: string }, { retry }: ErrorInfo) {
  return <LoadError retry={retry} className={props.className} />;
}

/** Keeps the header and footer in place when the data inside fails to load. */
export const LoadErrorBoundary = catchError(Fallback);
