# Spec: bilingual storefront (pt-BR + en)

Status: implemented
Decisions recorded in `docs/adr/0001-build-per-locale-with-angular-localize.md`; vocabulary in `GLOSSARY.md`.

## Problem Statement

The storefront spoke two languages at once and neither of them properly. Every visible string was
in English, while the prefilled order message that goes to WhatsApp was in Portuguese — so a
Brazilian visitor read an English page and then sent a Portuguese message they never saw. The
document declared `lang="en"`, which made screen readers pronounce Portuguese content with English
rules and told search engines the page was English only.

There was also no way to ask for the other locale: one URL served one language, a shared link always
landed in English, and nothing distinguished the Portuguese page from the English one for a crawler.
Because the site is prerendered static content whose whole value is its copy, getting this wrong
shows up as a flash of the wrong language and a diluted search presence.

## Solution

Portuguese became the language the site is written in, and English became a translation of it. The
build produces one prerendered static variant per locale:

- `/pt-BR/` — Portuguese, the canonical version and the one `/` redirects to.
- `/en/` — English.

Each variant ships its own HTML with the right `lang`, title, description and canonical URL, so a
shared link carries its language and a crawler sees two distinct pages. A language switcher in the
header — a globe icon that opens a menu listing the two locales in their own names — takes the
visitor to the same page in the other locale. Nothing is detected automatically and nothing is
remembered: the URL is the only source of truth for the locale.

Everything a visitor consumes is translated, not just the visible copy: accessible names, image
alternatives, page metadata and the prefilled order message.

## User Stories

1. As a Brazilian visitor opening the shop's domain, I want to land on the Portuguese page, so that
   I read the shop's story in my own language.
2. As a Brazilian visitor, I want the address bar to show `/pt-BR/`, so that I can tell which
   language I am reading and share it deliberately.
3. As an English-speaking visitor who received a Portuguese link, I want a visible way to switch to
   English, so that I do not have to guess that a translated version exists.
4. As an English-speaking visitor, I want the switch to keep me on the same page rather than send me
   to the homepage, so that I do not lose my place.
5. As any visitor, I want the switcher to name each locale in its own language ("Português",
   "English"), so that I can recognise the option even when I cannot read the current page.
6. As a keyboard user, I want to open the switcher with Enter or Space and move through the locales
   with the arrow keys, so that the page is fully usable without a pointer.
7. As a screen reader user, I want the switcher to announce itself as a language control along with
   the language I am reading, so that I know what it does before opening it.
8. As a screen reader user, I want the menu to mark which locale I am currently reading, so that I
   do not pick the one I am already on.
9. As a screen reader user, I want each menu item announced in its own language, so that "English"
   is not read with Portuguese pronunciation rules.
10. As a screen reader user, I want the document language declared correctly, so that my screen
    reader pronounces Portuguese as Portuguese and English as English.
11. As a screen reader user, I want aria-labels, link titles and image alternatives in the page's
    language, so that nothing is announced in a language I did not choose.
12. As a screen reader user on the Portuguese page, I want the order action announced as opening
    WhatsApp in a new tab in Portuguese, so that the warning is actually understandable.
13. As a visitor, I want the order action to prefill a WhatsApp message in the language of the page I
    was reading, so that the message I send is the one I could read.
14. As a visitor, I want the page to appear in its final language immediately, with no moment of
    English before the translation loads, so that the first impression is intact.
15. As a visitor on a slow connection, I want to read the whole hero before any JavaScript runs, so
    that the copy is never blocked by code.
16. As a visitor, I want the page title in the browser tab and my history to be in the page's
    language, so that I can find it among my open tabs.
17. As a visitor sharing a link on social media, I want the preview title and description in the
    language of the link I shared, so that my friends understand what they are opening.
18. As a search engine, I want each locale to have its own URL, `lang`, title, description and
    canonical link, so that I can index the Portuguese and the English page separately.
19. As a search engine, I want reciprocal `hreflang` links plus an `x-default`, so that I can serve
    the right variant to the right audience.
20. As someone clicking a bare domain link, I want a permanent redirect to the Portuguese page, so
    that my bookmarks and shared links settle on one canonical address.
21. As a visitor, I do not want the site to override my language choice on a later visit, so that
    the URL I typed is the page I get.
22. As a developer, I want to write Portuguese directly in the templates, so that the source of
    truth is readable and does not need an indirection layer.
23. As a developer adding a string, I want to add the Portuguese text with a stable, namespaced
    message id, so that the translation survives copy edits around it.
24. As a developer, I want a production build to fail when a message has no English translation, so
    that a half-translated page can never ship.
25. As a developer, I want an extraction command that regenerates the catalog skeleton, so that I
    can see exactly which ids are new or removed.
26. As a developer, I want `pnpm start` to show the Portuguese site and a separate command for
    English, so that I can develop each variant without fighting the tooling.
27. As a developer, I want the localize runtime available in unit tests, so that component specs
    render the same source text as production.
28. As a translator or editor, I want all English strings in one catalog, so that a copy review is a
    single file to read.
29. As the shop owner, I want the brand name to stay "Burger Shop" in both locales, so that the shop
    is called the same thing everywhere.
30. As the shop owner, I want the English page to read like it was written for English speakers, not
    like a literal translation, so that the tone survives.
31. As the shop owner, I want the mobile layout to survive the longer English copy, so that the
    English page does not look broken.
32. As an operator, I want one documented place that holds the redirect from `/`, so that moving
    hosts does not silently drop it.

## Implementation Decisions

### Locale model

- A `LocaleId` type with exactly the supported values (`"pt-BR"`, `"en"`) and a registry of locales
  carrying the native label and the absolute path of each prerendered document. Everything that
  needs to know "which locales exist" reads from this registry; nothing else hardcodes the list.
- The locale of a running build comes from Angular's `LOCALE_ID`, supplied by the build rather than
  parsed from the URL in application code. An unknown id falls back to the default locale instead of
  failing, so a build with a locale missing from the registry still renders.
- The registry is also the switcher's data source, so adding a third language is a change to the
  build configuration plus one registry entry.
- The default locale — where `/` lands, what `x-default` points at and what an unknown `LOCALE_ID`
  falls back to — is the `i18n.sourceLocale` of the workspace build configuration, which the root
  redirect is generated from, and `DEFAULT_LOCALE` in the registry, the runtime copy of the same
  value. Sharing the value with the source locale is a choice, not a consequence: the copy is
  written in the language the bare domain should open, so one value carries both roles — but the
  build configuration stays the source of truth and the registry mirrors it, so changing one is
  changing the other.

### Build and prerender

- The workspace build configuration declares `pt-BR` as the source locale and `en` with its
  translation catalog; production builds localize every locale, with prerendering enabled and a
  static output mode. Prerendering brings in the SSR tooling as a build-time-only dependency; no
  server process is deployed.
- Missing translations are errors in production builds, so a string added without a translation
  breaks the build instead of shipping Portuguese inside the English page.
- The development server is configured for the source locale only, because the tooling supports one
  locale at a time; a second serve script targets English.
- A dedicated extraction script regenerates the catalog skeleton from the templates and TypeScript.
- The document title is written in the source locale in the static document, so the prerendered and
  a JavaScript-less view carry a meaningful title before the metadata step runs.

### Page metadata

- A single owner of the document head sets the localized `title` and description, the Open Graph
  tags (type, site name, title, description, locale and alternate locale) and the canonical and
  `hreflang` links — including `x-default`, which points at the default locale.
- It runs during prerendering as well as on the client, so the generated HTML already carries the
  tags. Every `link` and `meta` it writes is keyed, so the client booting over prerendered markup
  updates the tag instead of appending a duplicate.
- Canonical and `hreflang` need absolute URLs to be honoured, so a configurable site URL turns them
  absolute. Without it the canonical stays relative — which still resolves to the current page —
  and the `hreflang` links, which have no meaningful relative form, are left out entirely rather
  than emitted wrong.
- Open Graph locales use the `ll_TT` form (`pt_BR`, `en_US`), which is what the protocol expects,
  not the BCP 47 id used everywhere else.

### Translated surfaces

- Source copy is Portuguese, informal register, keeping the energetic tone of the former English
  hero. The English catalog is an adaptation, not a literal rendering; the brand name is never
  translated.
- Every user-facing string is in scope: visible copy, accessible names, link titles, image
  alternatives, page metadata and the prefilled order message. Attributes that assistive technology
  reads are marked with the attribute form of the marker rather than the element form.
- The order message is no longer a constant owned by the WhatsApp link builder. The builder stays a
  pure function that takes the message as an option; the caller supplies the localized text, so the
  message follows the page's locale.
- Message ids are hand-written and namespaced by surface (`header.*`, `hero.*`, `app.*`,
  `languageSwitcher.*`, `whatsapp.*`) instead of the compiler's text-derived defaults.

### Language switcher

- A globe icon button in the header, with an accessible name that names the control and the locale
  currently being read, opens a menu with one item per locale.
- Each item is a real anchor to that locale's path carrying `hreflang`, `lang` and — for the locale
  being read — `aria-current`. A plain link keeps the menu usable by crawlers and by middle-click,
  and the per-item `lang` stops a screen reader from reading "English" as Portuguese.
- Switching is a navigation to the other prerendered document, so the bundle only ever contains one
  locale.

### Deployment

- The build emits one directory per locale and nothing at the root, so a build step writes the
  redirect from `/` into the output folder in the formats the common static hosts read: a
  `_redirects` rule (Netlify, Cloudflare Pages) and an HTML fallback with a refresh plus a script for
  hosts without redirect rules (GitHub Pages, S3). The fallback keeps its canonical pointing at the
  locale URL, so a soft redirect does not become the indexed page.
- The same step writes a `serve.json` for the local preview, so `pnpm preview` answers `/` with the
  301 a host applies instead of the soft redirect, and what is checked locally is the built artifact.
- The redirect lives in the build output rather than in the public assets directory, because public
  assets are copied into every locale's output folder.
- Vercel reads its own configuration format; the equivalent rule is documented rather than
  generated.

## Testing Decisions

A good test here asserts what a visitor, a screen reader or a crawler observes — rendered text, link
targets, accessible names, document language — never the catalog structure, the message ids or the
number of `$localize` calls. Tests run in the source locale, which is also the reference copy, so
they double as a guard for the Portuguese wording.

Seams, from highest to lowest:

1. **Component specs via TestBed (existing seam).** The header, hero and language-switcher specs
   render the real component and assert on the DOM: the switcher's trigger name, item labels,
   target paths and `aria-current`, and the localized order action including its accessible name.
   Prior art: the existing `Header` and `Hero` specs.
2. **Pure function specs (existing seam).** The WhatsApp link builder keeps its standalone spec,
   now pinning that the message is supplied by the caller. The metadata owner has its own spec over
   a rendered document, covering the exact tags written and the no-duplicates guarantee.
3. **Build verification (manual, one gate).** A localized build asserting that both locale folders
   exist, each static document declares its own `lang`, and the hero copy inside the HTML is in that
   locale's language. This is the check that catches a prerender that silently falls back to the
   source locale; it belongs to the build pipeline rather than to a unit test.

No new unit-test seams beyond the ones above were introduced.

## Out of Scope

- Automatic language detection (`navigator.language`) and remembered preferences (cookies or local
  storage): the URL is the only source of truth.
- Server-side language negotiation, geo-routing or a runtime locale switch without a reload.
- More than two locales, right-to-left layout, or locale-specific typography and fonts.
- Localized images, videos or animation copy (the hero burger is language-neutral).
- Content management, a translation platform integration, or review workflows beyond the catalog.
- Translating developer-facing strings: logs, build output, code comments, specs and documentation
  stay in English.
- A localized 404 page or a "this page exists in another language" notice.
- Localized structured data, since the site publishes none today.
- A dedicated `pt-BR` locale data registration. CLDR's `pt` is Brazilian Portuguese, so the locale id
  stays `pt-BR` — the part that URLs and `<html lang>` expose — while formatted numbers and dates,
  which the page does not render yet, would resolve through `pt`.

## Further Notes

- The implementation lives on the landing-page state of `develop` (header, hero, app configuration,
  environment files), not on `main`, where only the Angular placeholder exists.
- The former English hero copy was the raw material for the English catalog, but was rewritten as an
  adaptation rather than copied verbatim.
- English copy is measurably longer than Portuguese in the hero heading and paragraph; the entrance
  animation splits text into words and lines, so the English variant deserves a visual pass beyond
  the automated checks.
- ICU plurals are not needed today but become relevant if the site starts showing counts (for
  example, a number of menu items); the catalog format supports them without changing the approach.
- The order message lives with the other localized constants so that a copy change does not touch
  the URL builder.
