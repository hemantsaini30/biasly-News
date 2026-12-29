# Prompt: biasly design system

## Goal

Implement the biasly design system from the attached UI reference board ("Design System v1.0"): design tokens, font, and reusable presentational components, plus a development-only preview page to compare against the board.

No data fetching, database, auth, scraping, or AI work.

## Skills read

- `AGENTS.md`
- None of the approved skills apply (no auth, database, scraping, or AI work).
- Next.js docs: CSS and font guides in `node_modules/next/dist/docs/app/getting-started/` (`css.md`, `fonts.md`). Read `images.md` before writing the card.

## Existing code inspected

- `app/layout.tsx`: create-next-app default, Geist fonts, default metadata.
- `app/globals.css`: Tailwind v4 import, two color variables, dark-mode override, Arial body font.
- `app/page.tsx`: uncommitted placeholder (`<h1>My Page</h1>`).
- `next.config.ts`: `cacheComponents`, `partialPrefetching`, Tailwind via `@tailwindcss/turbopack` (no PostCSS config).
- `package.json`: Next 16.5.3, React 19.3.1, Tailwind 4.3.3. No shadcn/ui, no `typecheck` script.
- Baseline: `tsc --noEmit` passes. `eslint` has 0 errors and 1 warning, from a template file inside `.agents/`.

## Decisions and assumptions

1. **Printed values win over rendered pixels.** The board's swatches render slightly differently from their hex labels (most visibly Right Bias). Use the labeled hex values.
2. **Light theme only.** The board defines no dark palette, so the current dark-mode override is removed.
3. **shadcn/ui conventions, set up by hand.** Add `components.json`, `lib/utils.ts` (`cn`), and `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`. Do not run `shadcn init`, which would rewrite `globals.css`.
4. **Icons come from `lucide-react`** (line style, 2px stroke, rounded caps, matching the board).
5. **Preview route `/design-system`**, which returns `notFound()` in production. It is not a product page. `app/page.tsx` is left untouched.
6. **No site header or footer yet.** The dark bar at the bottom of the board is read as the board's own footer, not an app footer.
7. **Card follows AGENTS.md where the board differs.** The board shows category and region, which the data model does not store. The meta line shows source and published date. The card also shows sentiment, the "AI-estimated" framing label, and confidence, as section 19 requires. Read time is an optional prop.
8. **Bias meter widths come from data.** The board's card example reads 25 / 50 / 49, which totals 124. Real values total 100 (section 19).
9. **States the board does not clearly distinguish** (Primary and Secondary hover look nearly identical to default): Primary hover `#2A2B30`, Secondary and Outline hover `#F6F6F6`, Text hover `#1D4ED8`.
10. **Component sizes are estimated from the board**, which is not a 1:1 artboard.

## Files likely to change

| File | Change |
| --- | --- |
| `app/globals.css` | Tokens in `@theme` |
| `app/layout.tsx` | Poppins, metadata |
| `lib/utils.ts` | New: `cn` |
| `components.json` | New: shadcn config |
| `components/brand/logo.tsx` | New |
| `components/ui/button.tsx` | New |
| `components/ui/chip.tsx` | New |
| `components/ui/container.tsx` | New |
| `components/news/bias-meter.tsx` | New |
| `components/news/article-card.tsx` | New |
| `app/design-system/page.tsx` | New: preview |
| `public/sample-article.svg` | New: placeholder image for the preview |
| `package.json`, `package-lock.json` | Dependencies, `typecheck` script |

## Visual interpretation

A calm editorial interface: white surfaces, near-black text, thin grey borders, very little shadow. Color is reserved for political framing (red, grey, blue). Nothing else competes with it.

## Colors

| Token | Value | Use |
| --- | --- | --- |
| `foreground` | `#0D0D0F` | Primary text |
| `muted-foreground` | `#6B7280` | Secondary text, meta |
| `surface` | `#F6F6F6` | Page surface |
| `background` | `#FFFFFF` | Cards, primary background |
| `secondary` | `#F0F0F0` | Secondary background |
| `border` | `#E5E7EB` | Borders |
| `divider` | `#E5E7EB` | Dividers |
| `bias-left` | `#B42318` | Left segment (white text) |
| `bias-center` | `#E5E7EB` | Center segment (dark text) |
| `bias-right` | `#1D4ED8` | Right segment (white text) |
| `primary` | `#1A1B1F` | Primary button (estimated) |

## Typography

Poppins through `next/font/google`, weights 400, 500, 600, 700, subset `latin`.

| Utility | Use | Size | Weight | Line height |
| --- | --- | --- | --- | --- |
| `text-h1` | Page title | 32px | 700 | 1.2 |
| `text-h2` | Section title | 24px | 600 | 1.3 |
| `text-h3` | Card title | 20px | 600 | 1.3 |
| `text-h4` | Subheading | 16px | 500 | 1.4 |
| `text-body-lg` | Important content | 16px | 400 | 1.6 |
| `text-body` | Body | 14px | 400 | 1.6 |
| `text-body-sm` | Supporting | 13px | 400 | 1.6 |
| `text-caption` | Labels, meta | 11px | 400 | 1.4 |

## Spacing, grid, shadows, radius

- Spacing: 4px base (Tailwind default). Board steps: 4, 8, 16, 24, 32, 40, 64.
- Grid: container max width 1280px, 12 columns, 24px gutter, 24px side margin.
- Shadows:
  - `sm`: `0 1px 2px rgba(0,0,0,0.05)`
  - `md`: `0 4px 12px rgba(0,0,0,0.08)`
  - `lg`: `0 12px 24px rgba(0,0,0,0.12)`
- Radius: `sm` 4px, `md` 8px, `lg` 12px, `full` 9999px.

## Implementation requirements

- Define tokens once in `app/globals.css` with Tailwind v4 `@theme`. No hex values in component files.
- Configure `tailwind-merge` (`extendTailwindMerge`) with the custom text sizes, so `cn` does not drop `text-body-sm` when a text color is also applied.
- **Logo:** "biasly" wordmark in Poppins 700 with a smaller secondary-colored "News" beneath, aligned as on the board. Default and inverse (on dark) variants. Optional tagline: "Balanced news coverage, powered by AI."
- **Button:** variants `primary`, `secondary`, `outline`, `text`. States: default, hover, focus-visible, disabled (grey fill, grey text). About 32px high, 16px horizontal padding, 13px semibold, 8px radius. Defaults to `type="button"`.
- **Chip:** grey fill, 11 to 12px medium text, about 26px high, trailing plus icon.
- **BiasMeter:** props `left`, `center`, `right` (0 to 100). Sizes `md` (about 26px high) and `sm` (about 20px). Optional 0% / 50% / 100% scale. Hide a segment's visible label when it is too narrow to fit, hide zero-width segments, and give the whole meter an accessible label with all three values.
- **ArticleCard:** typed props only. Image on the left (about 38% of card width, 8px radius) with a decorative info icon top right. Then meta line, title (`text-h3`), summary (`text-body-sm`, secondary), sentiment / framing / confidence line, small bias meter, and time plus optional read time with icons. White, 1px border, 12px radius.
- The card receives preformatted date strings. Do not read the current time inside it (`cacheComponents` is on).
- Use `next/image`. Remote source hosts are not known yet, so pass `unoptimized` instead of guessing `remotePatterns`.
- **Preview page:** sections for brand, colors, typography, buttons, chips, bias meter, icons, card, spacing, grid, shadows, radius. Sample content must be obviously fictional.
- Server Components only. No `"use client"` unless required.
- Metadata: title "biasly News", description "Balanced news coverage, powered by AI."

## Responsiveness

- Card stacks (image on top, 16:9) below 640px and is side by side from 640px.
- Container keeps 24px side margins at every width.
- Preview grids collapse to one column on small screens.
- No horizontal page scroll at 360px.

## Security requirements

- No secrets, environment variables, or external calls from the browser.
- The preview route is unavailable in production.

## Pixel-perfect expectations

- Colors, type scale, shadows, radius, and grid match the board's printed values exactly.
- Component dimensions match the board visually (see assumption 10).

## Acceptance criteria

- [ ] All tokens above exist and are used by the components.
- [ ] Poppins is applied app-wide; Geist and Arial are gone.
- [ ] Buttons, chips, bias meter, card, and logo visually match the board.
- [ ] Card shows every field AGENTS.md section 19 requires.
- [ ] `/design-system` renders in development and returns 404 in production.
- [ ] Typecheck, lint, and build pass with no new warnings.

## Checks to run

```bash
npm run typecheck
npm run lint
npm run build
```

## Manual test steps after implementation

1. `npm run dev`
2. Open `http://localhost:3000/design-system` and compare each section with the board.
3. Hover and tab through the buttons to check hover and focus states.
4. Resize to 360px, 768px, and 1280px; check the card layout and that nothing scrolls sideways.
5. `npm run build`, then `npm run start`, and confirm `/design-system` returns 404.
