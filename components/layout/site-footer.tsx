import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/ui/container";

const linkColumns = [
  { title: "Company", items: ["About", "Careers", "Press", "Contact"] },
  {
    title: "Help",
    items: ["Help Center", "Guides", "Privacy Policy", "Terms of Service"],
  },
];

// lucide-react has no brand icons, so these are inline.
const socials: { name: string; icon: ReactNode }[] = [
  {
    name: "X",
    icon: (
      <path d="M17.7 3h3.1l-6.8 7.8L22 21h-6.3l-4.9-6.4L5.2 21H2.1l7.3-8.3L1.7 3h6.4l4.4 5.9L17.7 3Zm-1.1 16.2h1.7L7.2 4.7H5.4l11.2 14.5Z" />
    ),
  },
  {
    name: "LinkedIn",
    icon: (
      <path d="M3.4 8.6h3.8V21H3.4V8.6ZM5.3 2.7a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4ZM9.6 8.6h3.6v1.7c.5-1 1.8-2 3.7-2 3.9 0 4.6 2.5 4.6 5.8V21h-3.8v-6.1c0-1.5 0-3.3-2-3.3s-2.3 1.6-2.3 3.2V21H9.6V8.6Z" />
    ),
  },
  {
    name: "Instagram",
    icon: (
      <path
        fillRule="evenodd"
        d="M7.5 2.5h9a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5h-9a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5ZM12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4Zm0 1.9a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6Zm5-3.6a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z"
      />
    ),
  },
  {
    name: "YouTube",
    icon: (
      <path
        fillRule="evenodd"
        d="M5.5 5h13A3.5 3.5 0 0 1 22 8.5v7a3.5 3.5 0 0 1-3.5 3.5h-13A3.5 3.5 0 0 1 2 15.5v-7A3.5 3.5 0 0 1 5.5 5ZM10 8.7v6.6l5.6-3.3L10 8.7Z"
      />
    ),
  },
];

// The links have no pages yet, so they are shown as text.
export function SiteFooter() {
  return (
    <footer className="bg-primary text-body-sm text-primary-foreground">
      <Container>
        <div className="grid grid-cols-2 gap-8 pt-5 pb-4 md:grid-cols-[1.4fr_1fr_1fr_1.4fr] xl:min-h-37.5 xl:grid-cols-[22rem_15.25rem_16rem_1fr] xl:gap-0 xl:pl-4">
          <div className="col-span-2 md:col-span-1">
            <Logo inverse className="items-start" />
            <p className="mt-3 max-w-44">
              Balanced news coverage powered by AI.
            </p>
          </div>

          {linkColumns.map((column) => (
            <div key={column.title}>
              <h2 className="font-semibold">{column.title}</h2>
              <ul className="mt-1 leading-[1.4375rem]">
                {column.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}

          <div className="col-span-2 md:col-span-1">
            <h2 className="font-semibold">Connect</h2>
            <ul className="mt-3 flex gap-7">
              {socials.map((social) => (
                <li key={social.name}>
                  <svg
                    role="img"
                    aria-label={social.name}
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="size-4.5"
                  >
                    {social.icon}
                  </svg>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>

      <div className="border-t border-background/15">
        <Container className="flex min-h-10 items-center py-2 xl:pl-4">
          <p>© 2026 Biasly News. All rights reserved.</p>
        </Container>
      </div>
    </footer>
  );
}
