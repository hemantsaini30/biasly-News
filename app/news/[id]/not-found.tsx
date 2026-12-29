import Link from "next/link";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function ArticleNotFound() {
  return (
    <>
      <SiteHeader showTopics={false} isHome={false} />

      <main className="flex-1">
        <Container className="py-20">
          <h1 className="text-h1">Article not found</h1>
          <p className="mt-3 text-body-lg text-muted-foreground">
            This story does not exist or is no longer available.
          </p>
          <Link href="/" className={buttonVariants({ className: "mt-6 h-11" })}>
            Back to Top News
          </Link>
        </Container>
      </main>

      <SiteFooter />
    </>
  );
}
