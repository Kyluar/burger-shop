# Translations are built per locale with `@angular/localize`

## Status

accepted

## Context

The landing page ships in two languages: Portuguese (Brazil) is the source
locale and English is a translation. The copy has to stay indexable and
shareable, so each language needs its own URL, its own `<title>`, description
and `hreflang` links — and the HTML has to carry the translated text before any
JavaScript runs.

## Decision

Translation is resolved **at build time** with `@angular/localize`. Templates
carry `i18n` markers with custom ids (`@@hero.title`), and TypeScript copy goes
through `$localize`. `ng build` localizes every locale declared in `angular.json`
and emits one static directory per locale: `/pt-BR/` and `/en/`, each
prerendered through `@angular/ssr` with `outputMode: "static"` (no server runs in
production).

Switching language is a navigation to the other locale's URL, not a runtime
swap. `LanguageSwitcher` renders plain links, so the current locale is the only
locale the bundle ever contains.

`src/locale/messages.en.xlf` is the English catalog. `i18nMissingTranslation`
is `error` in production: a string added without a translation breaks the build
instead of shipping in Portuguese inside the English page.

## Considered Options

- **Transloco / ngx-translate (runtime).** Instant switching without a reload,
  but the prerendered HTML and the hydrated client have two sources of truth for
  the same string, and the bundle carries every locale.
- **A hand-written signals service.** No dependency, but ICU plurals, extraction
  and merge would all have to be rebuilt by hand.

## Consequences

- `ng serve` supports a single locale at a time: `pnpm start` serves pt-BR,
  `pnpm start:en` serves the English build. Because the switcher is a pair of
  links to the localized documents, a single-locale dev server cannot honour
  them: it falls back to the one document it built for any other path. `pnpm
  preview` builds every locale and serves `dist/` with `serve`, for checking the
  switcher locally.
- `/` is not produced by the build. `scripts/write-root-redirect.mjs` writes, in
  the output folder, a 301 rule (`_redirects`), an HTML fallback for hosts
  without redirect configuration, and the `serve.json` that `pnpm preview` reads
  from the directory it serves — so the root redirect is written from one place,
  in the `i18n.sourceLocale` declared in `angular.json`.
- `siteUrl` in `environments/environment.ts` is what turns the canonical and
  `hreflang` links into absolute URLs; without it they stay relative.
- Angular has no `pt-BR` locale data, so the CLI logs `Locale data for 'pt-BR'
  cannot be found. Using locale data for 'pt'.` on every build. That is expected:
  CLDR's `pt` is Brazilian Portuguese, and the locale id stays `pt-BR` because
  the URL and the `<html lang>` are the parts search engines read.
- Every locale directory is a self-contained artifact, assets included: the CLI
  copies the public assets into each locale and the bundler emits bundled media
  once per locale, so identical bytes (hero images, fonts, icons — about 1.5 MB
  today) are stored once for `/pt-BR/` and once for `/en/`. This duplication is
  accepted on purpose. It costs nothing on the wire, because a visitor's
  document only points at files inside its own locale, and little at deploy
  time, because matching content hashes let the CDN deduplicate. What it does
  cost is artifact size, plus one re-download for the rare visitor who switches
  locale, since the two URLs are separate cache entries. Deduplicating would
  mean serving shared media from an absolute root path, which re-couples every
  locale build to a published root and breaks deploys under a subpath — the
  same coupling the switcher, the canonical and the `hreflang` links avoid on
  purpose. Revisit this when the locale count grows or the media stops being a
  handful of images; the fix then is media on its own origin or CDN, not moving
  files around inside `dist`.
