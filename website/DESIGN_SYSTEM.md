# Pypr Design System

Source of truth for tokens: `src/app/globals.css`. Product data: `src/lib/products.ts`.

## Brand
Premium, minimal, technical, editorial. References for quality (not to copy): Linear, Vercel, Stripe, Raycast. Logo: faceted prism symbol + lowercase `pypr` wordmark (Space Grotesk bold). See Logo below. One brand accent (lime); products get restrained accents.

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
| motion (coral) | #FF8A68 | #C2410C |

Dark is default; theme via `next-themes` (class `.dark`). Product accents are for text, icons and illustrations only, never large fills. Brand lime is for small marks (dots, indices). Never put brand text on a light surface in dark-theme value. Contrast of `muted` and accents on their backgrounds has not been formally audited; run an audit before launch.

## Logo
Asymmetrical three-facet prism + lowercase `pypr` wordmark (Space Grotesk bold).

**Files:** `src/components/branding/pypr-symbol.tsx` (geometry), `pypr-logo.tsx` (`<PyprLogo variant="full|symbol|wordmark" size="sm|md|lg|xl" className? />`, sizes = prism height 18/24/36/56px), `src/components/logo.tsx` (home link used by Nav and Footer), `src/app/icon.svg` (favicon, symbol only, wider gaps, follows OS `prefers-color-scheme`).

**Geometry** (viewBox 66x54): apex P(52,4) upper right, tail T(3,50) bottom left, short right edge to Q(62,40), off-centre junction J(46.7,29.4). Facets: left ~45%, bottom ~35%, right ~20% of the area. Gaps are real negative space (SVG mask, 1.3 units), outer corners rounded (stroke-linejoin round). One set of paths for both themes.

**Themes** (CSS only, `.pypr-mono` / `.pypr-spectrum` in `globals.css`, no JS redraw). Light: left #525252, bottom #171717, right #737373, subtle gradients and gloss; wordmark `foreground`. Dark: left cyan #22D3EE, blue #3B82F6, violet #8B5CF6; bottom #06B6D4, #4F46E5, #9333EA; right #D946EF, #FB7185, #F59E0B; wordmark `foreground`. Gradient and mask ids are unique per instance (`useId`).

**Clear space:** at least half the prism height on all sides. **Minimum size:** symbol 16px tall (favicon), full logo 18px prism height.

**Do:** use `PyprLogo`, keep the prism left of the wordmark, use symbol-only for icons. **Don't:** recolor the facets outside the two themes, flip or symmetrize the prism, add shadows, outlines or a container shape, set the wordmark in another font, use the full logo as a favicon.

## Typography
Headings: Space Grotesk (`font-display`), tight tracking (-0.03 to -0.04em), weight 600. Body: Inter. Mono labels: system mono, uppercase, wide tracking. Loaded via `next/font/google`. Scale: hero 48→72px, section 36→48px, body 16–18px, line-height 1.6.

## Spacing and layout
4px base (Tailwind default scale). Max container `80rem` (1280px, token `max-w-page`), 24px side gutters. Section padding `py-24`. Generous whitespace, borders over shadows.

## Components
`Button` (primary/secondary/ghost, sm/md/lg), `Nav` (+ mobile menu), `Footer`, `Logo`, `ThemeToggle`, `SectionHeading`, `StatusBadge` (Live/Beta/Coming Soon), `Constellation` (hero: prism at centre, one node per product from `products`, beam to the selected node, detail panel per product; all panels render without JS), `ProductVisual`, `Reveal`. `components.json` is set up so `shadcn add` works. Add components only when used twice.

## Motion
Entrance fade+rise (500ms, once) via `Reveal`; card hover lift 4px; icon nudge on link hover. All motion honors `prefers-reduced-motion` (Motion's `useReducedMotion` and a global CSS fallback). No parallax, neon, or looping effects.

Scroll story (`ScrollStory`, section `#story`): a 520svh track with a pinned stage. Scroll progress drives the incoming light and each product beam (pathLength), and switches five chapters (Pypr, Apply, Board, Motion, Grow). The chapter rail is clickable. With `prefers-reduced-motion` it renders as plain stacked chapters, no pinning. Beams use product accents on lines and text only, per the Own Hue rule.

## Responsive
Mobile-first. Breakpoints: `md` 768 (nav inline, 2-col cards), `lg` 1024 (3-col cards, split hero). Mobile nav is a disclosure with `aria-expanded`.

## Accessibility (target WCAG 2.2 AA)
Semantic landmarks, skip link, one `h1`, labelled sections, visible 2px focus ring, keyboard-operable menu, decorative SVG `aria-hidden`, status shown as text not color alone. Not yet verified with a screen reader or automated audit.
