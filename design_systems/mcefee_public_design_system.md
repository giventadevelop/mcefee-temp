# MCEFEE public design system

The public site uses one system: the modernist homepage and events layout. Styles live in [`src/styles/modernist-homepage.css`](../src/styles/modernist-homepage.css) and apply only when `body` has `modernist-home`. The homepage (`/`) and the events page (`/events`) are the two references. Other public pages reuse the events shell.

The JSON and HTML files already in this folder (`mosc`, `syro_malabar`, `mosc_Temp_redesign`, `design_samples`, `event_site_general_design*.json`) are older church and prototype samples. They are not the public MCEFEE system. Do not apply sacred cards, particle backgrounds, or MOSC color tokens to public pages.

## Source of truth

| Piece | Where it lives |
| --- | --- |
| Tokens, layout, components | `src/styles/modernist-homepage.css` |
| Font load | `src/app/layout.tsx` (`Archivo` 400 / 600 / 800) |
| Body class | `modernist-home` on public routes (layout SSR) |
| Homepage | `src/components/modernist/ModernistHomePage.tsx` |
| Events page | `src/app/events/EventsPageClient.tsx` |
| Shared inner-page shell | `src/components/modernist/ModernistSubpage.tsx` |
| Ribbon image | `/images/modernist/mcefee/public_ribbon.jpg` via `PUBLIC_RIBBON_IMAGE` in `src/lib/publicRibbonImage.ts` (no logo in the art) |

Selectors are prefixed `body.modernist-home` so admin and leftover routes stay untouched. New public UI should add `mh-` classes. It should not introduce a second palette.

## Color

Tokens are set on `body.modernist-home`.

| Token | Value | Use |
| --- | --- | --- |
| `--mh-bg` | `#f3f2f2` | Page background, light text on dark heroes |
| `--mh-surface` | `#eae9e9` | Search panel, featured media well |
| `--mh-text` | `#201e1d` | Body and headings |
| `--mh-accent` | `#ec3013` | Primary button, date, links, kicker dot |
| `--mh-accent-400` | `#ff9783` | Accent line inside a dark hero title |
| `--mh-accent-600` | `#dd2b0f` | Primary button hover |
| `--mh-accent-700` | `#ae1800` | Eyebrow, error text |
| `--mh-accent-100` | `#fff2ef` | Accent tag background |
| `--mh-accent-800` | `#7c1405` | Accent tag text |
| `--mh-neutral-100` | `#f8f4f4` | Neutral tag |
| `--mh-neutral-200` | `#eae7e7` | Admission chip, media well |
| `--mh-neutral-300` | `#d7d3d3` | Hairline borders, footer rules |
| `--mh-neutral-500` | `#9b9797` | Inactive toggle label |
| `--mh-neutral-700` | `#605d5d` | Meta, captions, footer links |
| `--mh-neutral-800` | `#444141` | Ledes, descriptions |
| `--mh-divider` | `#201e1d` at 40% | 2px section rules |
| `--mh-font` | `'Archivo', system-ui, sans-serif` | All modernist type |

Ribbon and hero scrims use `#1a1816`. Header glass uses `rgba(22, 16, 20, 0.9)` off the homepage and `rgba(20, 18, 16, 0.62)` when the homepage header is scrolled. The active nav underline is `#ffd166`.

Action colors are fixed and semantic. They are not the accent red.

| Role | Fill | Border | Class |
| --- | --- | --- | --- |
| Details | `#15803d` | `#15803d` | `mh-btn-details` |
| Calendar | `#ea580c` | `#ea580c` | `mh-btn-calendar` |
| Read more / pagination | `#4f46e5` | `#4f46e5` | `mh-btn-readmore` |
| Register | `#2563eb` | `#2563eb` | `mh-btn-register` |
| Tickets | `#db2777` | `#db2777` | `mh-btn-tickets` |
| Donate | `#0d9488` | `#0d9488` | `mh-btn-donate` |
| Copy address | `#2563eb` | `#1d4ed8` | `mh-event-icon-btn--copy` |
| Maps | `#15803d` | `#166534` | `mh-event-icon-btn--maps` |
| Share | `#7c3aed` | `#6d28d9` | `mh-event-icon-btn--share` |
| Ticketed admission | `#db2777` | `#be185d` | `mh-event-card-admission--ticketed` |
| Free admission | `#15803d` | `#166534` | `mh-event-card-admission--free` |
| Featured badge | `#2563eb` | `#1e3a8a` | `mh-event-card-badge` |

Future-events toggle is green (`#15803d`). Past-events toggle is blue (`#2563eb`).

## Type

One family: **Archivo**. Weights in use are 400 (body), 600 (labels, links), and 800 (headings and buttons).

| Style | Size | Weight | Tracking | Notes |
| --- | --- | --- | --- | --- |
| Body | 15px / 1.55 | 400 | normal | Set on `.modernist-home` |
| Eyebrow / kicker | 13px | 600 | `0.08em`, uppercase | `.mh-eyebrow`, hero kickers |
| Homepage poster title | `clamp(40px, 7vw, 88px)` | 800 | `-0.02em` | Line height 1.05, color `--mh-bg` |
| Events ribbon title | `clamp(28px, 4vw, 42px)` | 800 | `-0.015em` | Color `--mh-bg` |
| Section heading `.mh-h2` | `clamp(28px, 3.2vw, 40px)` | 800 | `-0.015em` | |
| Featured title | `clamp(28px, 3.5vw, 44px)` | 800 | `-0.015em` | |
| Event card title | 24px / 1.15 | 800 | `-0.01em` | |
| Lede | 15–17px | 400 | normal | Max about 48ch, `--mh-neutral-800` on light, near-white on ribbon |
| Button | 13px (15px in a CTA row) | 800 | normal | |
| Uppercase link `.mh-link` | 13px | 600 | `0.08em` | Accent, underline on hover |
| Field label | 12px | 600 | `0.06em`, uppercase | Search and forms |

Dates and times use `font-feature-settings: 'tnum' 1`.

## Shape, space, and rules

Corners on modernist controls are square. Buttons, search fields, toggles, badges, and icon buttons use `border-radius: 0`. Do not round them.

| Measure | Value |
| --- | --- |
| Page gutter | 72px desktop, 20px at 767px and below |
| Homepage section | `.mh-section` padding 72px |
| Events body | 64px 72px 96px; mobile 40px 20px 64px |
| Section rule | 2px solid `--mh-divider` |
| Hairline | 1px solid `--mh-neutral-300` |
| Stack gap between event cards | 48px (36px ≤1024px, 32px ≤767px) |
| Button padding | 10px 16px; CTA row 16px 24px; featured 14px 22px |
| Icon button | 48×48, 2px border, white 24px glyph |
| Share button | Height 48px, width auto, horizontal padding `0.85rem`, label 13px / 600 |
| Focus ring | 2px solid `--mh-accent`, offset 1px |

Grayscale media uses `.mh-grayscale`: `filter: grayscale(1) contrast(1.08)`. The events ribbon, and the same ribbon on other public pages, always carries this class.

## Homepage

The homepage is a poster, then stacked sections. It does not use the events ribbon.

1. **Poster hero** (`.mh-poster-hero`). Fixed frame `min-height: min(720px, 92vh)`. On viewports 768px and below the frame is 16:9 with `max-height: min(52vh, 360px)`. The slide image uses `object-fit: fill` so the whole poster sits in that frame. There is no dark scrim (`.mh-poster-hero-scrim` is `display: none`).
2. **Logo** (`.mh-poster-hero-logo`). Flush `left: 0`, transparent wordmark, `object-fit: contain`, drop shadow. The header brand logo is hidden on `/`.
3. **Copy** sits at the bottom left (`.mh-poster-hero-content`), max width `min(920px, 58%)`, padded clear of the 8rem header. Kicker, huge title, optional accent line (`.mh-accent-line` in `--mh-accent-400`), lede, then `.mh-cta-row`.
4. **Ticket overlay** is bottom-right (`.mh-poster-hero-ticket-overlay`). Slider controls are 48px white circles.
5. **On-sale band** (`.mh-onsale-band`) is full-bleed accent red with light type and a light button.
6. **Featured events** (`.mh-featured`) are a 7/5 split: media left (`object-fit: contain`), copy right, 2px divider rules. Below 1024px the media stacks on top. Venue tools in that row use the same 48px icon buttons as upcoming events.
7. **Upcoming events** reuse `.mh-event-card` inside `.mh-home-events-grid`: one card per row, flyer on top, details below.
8. **Culture strip** is three equal frames on `--mh-text`, images `object-fit: cover`, ratio 5/3 (16/9 stacked on small screens).
9. **Footer** is the light modernist footer, not a dark bar. Background `--mh-bg`, text `--mh-neutral-700`, headings `--mh-text`, links turn accent on hover, top border `--mh-neutral-300`.

## Events page

`/events` is the shell every other public listing and detail page should match.

```html
<main class="mh-events-page modernist-home">
  <section class="mh-events-hero" aria-label="Events">
    <figure class="mh-events-hero-media mh-grayscale">
      <!-- /images/modernist/mcefee/public_ribbon.jpg (PUBLIC_RIBBON_IMAGE), object-fit: cover -->
    </figure>
    <div class="mh-events-hero-scrim" aria-hidden="true"></div>
    <div class="mh-events-hero-content">
      <div class="mh-events-hero-kicker">…</div>
      <h1>…</h1>
      <p class="mh-events-hero-lede">…</p>
    </div>
  </section>
  <div class="mh-events-body">…</div>
</main>
```

`ModernistSubpage` renders this shell. Pass a short kicker, the page title, and a one-line lede. Put the page’s own content in the body.

### Ribbon

- Sits below the fixed header: `margin-top: var(--header-bar-height, 8rem)`.
- Fixed frame: **180px** tall (desktop), **160px** at 767px and below. `overflow: hidden`.
- Image: `object-fit: cover`, `object-position: center 26%`. That crop is shared. Do not change it per page.
- Scrim: dark gradient from `#1a1816` so the white title stays readable.
- Title is the only `h1`. Keep the lede to one short line. A long description belongs in the body, because the ribbon clips overflow.
- Optional `.mh-events-hero--ribbon` is the wide calendar-style variant (`aspect-ratio: 1818 / 456`). The standard events ribbon is the fixed 180px frame, not that variant.

### Body

- `.mh-events-toolbar` groups the list heading, future/past toggle, hint, and search. It ends with a 1px neutral rule.
- Search (`.mh-events-search`) is a surface panel with a 2px `--mh-text` top border. Desktop columns are `1.4fr 1.2fr auto`. Inputs are square, 15px Archivo, on `--mh-bg`, border `--mh-neutral-300`.
- Empty, loading, and error states use `.mh-events-empty`, `.mh-events-loading`, and `.mh-events-error`. Errors are accent-700 and weight 600.

### Event card

One card per row (`.mh-events-grid`). The card is transparent with a 2px `--mh-text` top border and 28px padding above the media.

- Flyer (`.mh-event-card-media`): full width, `height: auto`, `object-fit: contain`. The whole poster stays visible. Hover scale is `1.01`.
- Badge (`.mh-event-card-badge`): absolute, top-left, 11px uppercase, blue.
- Meta row: accent date on the left, admission chip on the right (ticketed pink, free green, default blue).
- Title 24px / 800. Caption and venue `--mh-neutral-800`. Description `--mh-neutral-700`.
- Actions (`.mh-event-card-actions`) are a wrap of solid `mh-btn` variants. Icons inside those buttons are white, 1.35rem on the events page.
- Venue tools (`.mh-event-card-loc-tools`) sit inline after the address: copy (blue), maps (green), share (purple, labeled). Both the featured row and the upcoming row use these classes. Do not use `.footer-copy-btn` for them. That class is the small footer control.

### Pagination

`.mh-events-pagination` has a top rule. Previous and Next are `.mh-btn.mh-btn-readmore.mh-events-page-btn` (indigo, min height 48px). The page label is `.mh-events-page-info` (indigo border `#4f46e5`, fill `#eef2ff`). The count line is centered under the row.

### Toggle

`.mh-events-toggle` is a green panel for future events and `.mh-events-toggle--past` turns it blue. The switch (`.mh-events-toggle-btn`) is 104×56 (92×52 on small screens), square, with a 44px thumb. Active label uses `.is-active`.

## Header

The header is fixed, `z-index: 50`, and `h-[8rem]` (`--header-bar-height`).

| State | Bar | Labels |
| --- | --- | --- |
| Homepage, top | Transparent, no blur, no border | White, shadow, active `#ffd166` |
| Homepage, scrolled | `rgba(20, 18, 16, 0.62)`, blur 18px | Same light labels |
| Every other public page | `rgba(22, 16, 20, 0.9)`, blur 18px, 1px white/12% bottom border | White. The wordmark is white, so the bar stays dark |

Homepage rules use `.header-glass--home`. Other pages must not pick up those transparent rules. Dropdown items can stay on their existing light menu surface. The mobile drawer logo plate is `#161014`.

## Buttons

Base is `.mh-btn`: inline flex, Archivo 800, 13px, square, transparent.

| Class | Look |
| --- | --- |
| `mh-btn-primary` | Accent fill, light text. Hover `--mh-accent-600` |
| `mh-btn-secondary` | Transparent, divider border. Hover 7% text wash |
| `mh-btn-ghost` | Accent text and currentColor border. Hover 10% accent wash |
| `mh-btn-on-dark` | Light text, light border, for red bands and dark heroes |
| `mh-btn-details` and the other solid roles | See the action-color table. Hover darkens the same hue |

Icon buttons (`.mh-event-icon-btn`) are a separate control: 48px square, 2px border, white icon, `scale(1.05)` and `brightness(1.08)` on hover. Share is the only one that grows sideways to fit its label.

Tags: `.mh-tag-accent` (blush / dark red), `.mh-tag-outline` (accent border), `.mh-tag-neutral`. The accent dot (`.mh-dot`) is 10×10 `--mh-accent` and sits in kickers.

## Inner pages

Public pages that are not the homepage use the events ribbon and body. Content stays in `.mh-events-body` on the light `--mh-bg` surface. Supporting blocks are white with a 1px `#e5e5e5`-family border (`border-neutral-200`) and square or lightly rounded corners. They are not glass cards.

Do not add `SubpageHomeDesignBackground`, `home-page-background` particles, `homepage-glass-card`, or `sacred-shadow` to these pages.

Pages already on this shell include events, about, team, sponsors, gallery, contact, calendar, polls, and the membership, profile, news, writings, downloads, services, family, links, achievements, projects, affiliations, and focus-group pages.

## Rules for new public UI

- Start from the events shell unless the page is the homepage.
- Use the `--mh-*` tokens and `mh-` classes. Do not invent a parallel palette.
- Keep corners square on buttons, fields, badges, and icon buttons.
- Use Archivo. Headings are weight 800 with slight negative tracking.
- One `h1`, and it lives in the ribbon. Body copy does not repeat it.
- Ribbon ledes stay one line. Long text goes in the body.
- Event flyers use `object-fit: contain`. The ribbon uses `object-fit: cover` at `center 26%` plus `.mh-grayscale`.
- Featured and upcoming venue tools both use `.mh-event-icon-btn`.
- Action buttons keep the semantic colors in the table above.
- Homepage header stays transparent at the top. Every other page keeps the dark frosted bar.
- Leave MOSC, Syro, and sacred styling out of this public tenant.
