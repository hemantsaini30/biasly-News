import { Suspense, type ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Container } from "@/components/ui/container";

/** Site chrome around Clerk's sign-in and sign-up forms. */
export function AuthPage({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader showTopics={false} isHome={false} />

      <main className="flex-1">
        <Container className="flex justify-center py-12">
          {/* Clerk's forms read the URL, so they need a boundary. */}
          <Suspense>{children}</Suspense>
        </Container>
      </main>

      <SiteFooter />
    </>
  );
}
