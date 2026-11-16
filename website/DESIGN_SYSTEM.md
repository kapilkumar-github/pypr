# Pypr Design System

Source of truth for tokens: `src/app/globals.css`. Product data: `src/lib/products.ts`.

## Brand
Premium, minimal, technical, editorial. References for quality (not to copy): Linear, Vercel, Stripe, Raycast. Wordmark: lowercase `pypr` + rounded-square mark with one brand dot. One brand accent (lime); products get restrained accents.

## Color tokens (semantic; use Tailwind names like `bg-surface`, `text-muted`)
| Token | Dark | Light |
|---|---|---|
| background | #090B10 | #FAFAF8 |
| surface | #11151D | #FFFFFF |
| surface-2 | #181E29 | #F2F4F7 |
| foreground | #F5F7FA | #151922 |
| muted | #A0A8B8 | #626B7A |
| border | #293241 | #E3E7ED |
| brand | #C8F560 | #5E7A00 |
| apply (indigo/violet) | #9D92FF | #5B4BDB |
| board (teal) | #2DD4BF | #0F766E |
| flow (coral) | #FF8A68 | #C2410C |

Dark is default; theme via `next-themes` (class `.dark`). Product accents are for text, icons and illustrations only, never large fills. Brand lime is for small marks (dots, indices). Never put brand text on a light surface in dark-theme value. Contrast of `muted` and accents on their backgrounds has not been formally audited; run an audit before launch.

## Typography
Headings: Space Grotesk (`font-display`), tight tracking (-0.03 to -0.04em), weight 600. Body: Inter. Mono labels: system mono, uppercase, wide tracking. Loaded via `next/font/google`. Scale: hero 48→72px, section 36→48px, body 16–18px, line-height 1.6.

## Spacing and layout
4px base (Tailwind default scale). Max container `80rem` (1280px, token `max-w-page`), 24px side gutters. Section padding `py-24`. Generous whitespace, borders over shadows.

## Components
`Button` (primary/secondary/ghost, sm/md/lg), `Nav` (+ mobile menu), `Footer`, `Logo`, `ThemeToggle`, `SectionHeading`, `StatusBadge` (Live/Beta/Coming Soon), `ProductCard`, `ProductVisual`, `HeroVisual`, `Reveal`. `components.json` is set up so `shadcn add` works. Add components only when used twice.

## Motion
Entrance fade+rise (500ms, once) via `Reveal`; card hover lift 4px; icon nudge on link hover. All motion honors `prefers-reduced-motion` (Motion's `useReducedMotion` and a global CSS fallback). No parallax, neon, or looping effects.

## Responsive
Mobile-first. Breakpoints: `md` 768 (nav inline, 2-col cards), `lg` 1024 (3-col cards, split hero). Mobile nav is a disclosure with `aria-expanded`.

## Accessibility (target WCAG 2.2 AA)
Semantic landmarks, skip link, one `h1`, labelled sections, visible 2px focus ring, keyboard-operable menu, decorative SVG `aria-hidden`, status shown as text not color alone. Not yet verified with a screen reader or automated audit.
