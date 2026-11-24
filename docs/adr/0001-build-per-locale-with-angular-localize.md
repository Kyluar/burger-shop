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
  `pnpm start:en` serves the English build.
- `/` is not produced by the build. `scripts/write-root-redirect.mjs` writes a
  301 rule (`_redirects`) plus an HTML fallback for hosts without redirect
  configuration.
- `siteUrl` in `environments/environment.ts` is what turns the canonical and
  `hreflang` links into absolute URLs; without it they stay relative.
- Angular has no `pt-BR` locale data, so the CLI logs `Locale data for 'pt-BR'
  cannot be found. Using locale data for 'pt'.` on every build. That is expected:
  CLDR's `pt` is Brazilian Portuguese, and the locale id stays `pt-BR` because
  the URL and the `<html lang>` are the parts search engines read.
