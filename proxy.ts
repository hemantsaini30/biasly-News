import { clerkMiddleware } from "@clerk/nextjs/server";

// Lets Clerk read the session. Each protected page calls `auth.protect()` itself.
export default clerkMiddleware();

export const config = {
  matcher: [
    // Every route except Next.js internals and static files.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
