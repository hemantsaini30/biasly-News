import {
  Bell,
  Bookmark,
  Calendar,
  ChartNoAxesCombined,
  CircleCheck,
  Clock,
  Ellipsis,
  ExternalLink,
  Info,
  Menu,
  Search,
  Share,
  SlidersHorizontal,
  Tag,
  User,
} from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { ArticleCard } from "@/components/news/article-card";
import { BiasMeter } from "@/components/news/bias-meter";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Design system | biasly News",
  robots: { index: false },
};

// Class names are written out in full so Tailwind can detect them.
const colorGroups = [
  {
    name: "Primary",
    colors: [
      { name: "Text primary", hex: "#0D0D0F", swatch: "bg-foreground" },
      { name: "Text secondary", hex: "#6B7280", swatch: "bg-muted-foreground" },
      { name: "Surface", hex: "#EEEFE9", swatch: "bg-surface" },
    ],
  },
  {
    name: "Semantic",
    colors: [
      { name: "Left bias", hex: "#881E1C", swatch: "bg-bias-left" },
      { name: "Center", hex: "#FEFEFE", swatch: "bg-bias-center" },
      { name: "Right bias", hex: "#09347E", swatch: "bg-bias-right" },
    ],
  },
  {
    name: "Neutrals",
    colors: [
      { name: "BG primary", hex: "#FFFFFF", swatch: "bg-background" },
      { name: "BG secondary", hex: "#E3E4DE", swatch: "bg-secondary" },
      { name: "Border", hex: "#C4C5C0", swatch: "bg-border" },
      { name: "Divider", hex: "#C4C5C0", swatch: "bg-divider" },
    ],
  },
];

const typeScale = [
  { style: "H1", use: "Page / screen title", spec: "32px · Bold · 1.2", className: "text-h1" },
  { style: "H2", use: "Section title", spec: "24px · SemiBold · 1.3", className: "text-h2" },
  { style: "H3", use: "Card / module title", spec: "20px · SemiBold · 1.3", className: "text-h3" },
  { style: "H4", use: "Subheading", spec: "16px · Medium · 1.4", className: "text-h4" },
  { style: "Body large", use: "Important content", spec: "16px · Regular · 1.6", className: "text-body-lg" },
  { style: "Body medium", use: "Body text", spec: "14px · Regular · 1.6", className: "text-body" },
  { style: "Body small", use: "Supporting text", spec: "13px · Regular · 1.6", className: "text-body-sm" },
  { style: "Caption", use: "Labels, meta text", spec: "11px · Regular · 1.4", className: "text-caption" },
];

const buttonRows = ["primary", "secondary", "text"] as const;

const icons = [
  Menu, Search, Bookmark, Clock, Info,
  Share, ExternalLink, Calendar, ChartNoAxesCombined, Tag,
  User, Bell, SlidersHorizontal, CircleCheck, Ellipsis,
];

const spacingSteps = [
  { px: 4, box: "size-1" },
  { px: 8, box: "size-2" },
  { px: 16, box: "size-4" },
  { px: 24, box: "size-6" },
  { px: 32, box: "size-8" },
  { px: 40, box: "size-10" },
  { px: 64, box: "size-16" },
];

const shadows = [
  { name: "Small", value: "0 1px 2px rgba(0,0,0,0.05)", className: "shadow-sm" },
  { name: "Medium", value: "0 4px 12px rgba(0,0,0,0.08)", className: "shadow-md" },
  { name: "Large", value: "0 12px 24px rgba(0,0,0,0.12)", className: "shadow-lg" },
];

const radii = [
  { name: "Small", value: "4px", className: "rounded-sm" },
  { name: "Medium", value: "8px", className: "rounded-md" },
  { name: "Large", value: "12px", className: "rounded-lg" },
  { name: "Full", value: "9999px", className: "rounded-full" },
];

function Section({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn("min-w-0 rounded-md border bg-background p-5", className)}
    >
      <h2 className="border-b border-divider pb-3 text-h4 font-semibold uppercase">
        {title}
      </h2>
      <div className="pt-4">{children}</div>
    </section>
  );
}

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <main className="py-6">
      <Container className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <h1 className="text-h1 lg:col-span-12">Design system v1.0</h1>

        <Section title="Brand" className="lg:col-span-4">
          <div className="flex flex-col items-center gap-6">
            <Logo size="lg" showTagline />
            <div className="flex w-full justify-center rounded-md bg-primary p-4">
              <Logo inverse />
            </div>
          </div>
        </Section>

        <Section title="Typography" className="lg:col-span-8">
          <p className="text-h1">Inter</p>
          <ul className="mt-4 divide-y divide-divider">
            {typeScale.map((item) => (
              <li
                key={item.style}
                className="flex flex-wrap items-baseline justify-between gap-2 py-2"
              >
                <span className={item.className}>
                  {item.style}: {item.use}
                </span>
                <span className="text-caption text-muted-foreground">
                  {item.spec}
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Colors" className="lg:col-span-6">
          <div className="space-y-5">
            {colorGroups.map((group) => (
              <div key={group.name}>
                <h3 className="text-caption font-semibold uppercase">
                  {group.name}
                </h3>
                <ul className="mt-2 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {group.colors.map((color) => (
                    <li key={color.name} className="text-caption">
                      <div
                        className={cn("h-12 w-16 rounded-sm border", color.swatch)}
                      />
                      <p className="mt-1 font-medium uppercase">{color.name}</p>
                      <p className="text-muted-foreground">{color.hex}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section title="UI elements" className="lg:col-span-6">
          <h3 className="text-caption font-semibold uppercase">Buttons</h3>
          <div className="mt-2 space-y-3">
            {buttonRows.map((variant) => (
              <div key={variant} className="flex flex-wrap items-center gap-3">
                <span className="w-20 text-caption font-medium capitalize">
                  {variant}
                </span>
                <Button variant={variant}>Button</Button>
                {variant === "text" ? (
                  <span className="w-20 text-center text-muted-foreground">
                    —
                  </span>
                ) : (
                  <Button variant="outline" className="w-20">
                    Outline
                  </Button>
                )}
                <Button variant={variant} disabled>
                  Disabled
                </Button>
              </div>
            ))}
          </div>

          <h3 className="mt-6 text-caption font-semibold uppercase">
            Chip / category
          </h3>
          <div className="mt-2 flex flex-wrap gap-3">
            <Chip>World Cup</Chip>
            <Chip>IPL</Chip>
            <Chip>Business &amp; Markets</Chip>
            <Chip>More</Chip>
          </div>

          <h3 className="mt-6 text-caption font-semibold uppercase">
            Bias meter
          </h3>
          <div className="mt-2 space-y-3">
            <BiasMeter left={25} center={50} right={25} showScale />
            <BiasMeter left={5} center={15} right={80} />
          </div>
        </Section>

        <Section title="Icons" className="lg:col-span-5">
          <ul className="grid grid-cols-5 justify-items-center gap-6">
            {icons.map((Icon, index) => (
              <li key={index}>
                <Icon aria-hidden className="size-6" />
              </li>
            ))}
          </ul>
          <p className="mt-6 text-body-sm text-muted-foreground">
            Line style · 2px stroke · Rounded caps
          </p>
        </Section>

        <Section title="Card example" className="lg:col-span-7">
          <ArticleCard
            href="/design-system"
            title="Sample headline: city council approves a revised transit plan"
            sourceName="Example Source"
            imageUrl="/sample-article.svg"
            publishedAt="2026-06-01T09:00:00Z"
            publishedLabel="2h ago"
            summary="Placeholder summary. The revised plan adds two bus routes and moves the review date forward."
            sentimentLabel="neutral"
            biasLabel="center"
            leftPercentage={25}
            centerPercentage={50}
            rightPercentage={25}
            confidence={0.82}
            readTimeLabel="12 min read"
          />
        </Section>

        <Section title="Spacing system (4px base)" className="lg:col-span-4">
          <ul className="flex flex-wrap items-end gap-4">
            {spacingSteps.map((step) => (
              <li key={step.px} className="flex flex-col items-center gap-2">
                <div className={cn("bg-bias-right/25", step.box)} />
                <span className="text-caption">{step.px}px</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Grid system" className="lg:col-span-8">
          <div className="grid grid-cols-12 gap-1 sm:gap-6">
            {Array.from({ length: 12 }, (_, index) => (
              <div key={index} className="h-24 bg-bias-right/15" />
            ))}
          </div>
          <p className="mt-3 text-body-sm text-muted-foreground">
            Container 1280px · 12 columns · Gutter 24px · Margin 24px
          </p>
        </Section>

        <Section title="Shadows" className="lg:col-span-6">
          <ul className="space-y-4">
            {shadows.map((shadow) => (
              <li key={shadow.name} className="flex items-center gap-4">
                <div
                  className={cn(
                    "size-10 shrink-0 rounded-sm border bg-background",
                    shadow.className,
                  )}
                />
                <div className="text-caption">
                  <p className="font-medium uppercase">{shadow.name}</p>
                  <p>{shadow.value}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Border radius" className="lg:col-span-6">
          <ul className="space-y-3">
            {radii.map((radius) => (
              <li key={radius.name} className="flex items-center gap-4">
                <div className={cn("size-8 border", radius.className)} />
                <span className="w-20 text-caption font-medium uppercase">
                  {radius.name}
                </span>
                <span className="text-caption">{radius.value}</span>
              </li>
            ))}
          </ul>
        </Section>
      </Container>
    </main>
  );
}
