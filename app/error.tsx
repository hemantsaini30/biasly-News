"use client";

import { LoadError } from "@/components/news/load-error";
import { Container } from "@/components/ui/container";

/** Catches what the boundaries inside each page do not. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="flex-1">
      <Container className="py-20">
        <LoadError retry={retry} />
      </Container>
    </main>
  );
}
