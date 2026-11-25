# BurgerShop

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.2.1.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Internationalization

The copy is written in Brazilian Portuguese and translated to English at build
time with `@angular/localize` (see
[the ADR](./docs/adr/0001-build-per-locale-with-angular-localize.md)). Each
locale is a prerendered directory: `/pt-BR/` and `/en/`.

```bash
pnpm start       # dev server, pt-BR only
pnpm start:en    # dev server, English build
pnpm build       # both locales into dist/, plus the root redirect
pnpm preview     # build, then serve dist/ so the switcher works
```

`ng serve` only handles one locale at a time, so the two commands above. The
switcher links to `/pt-BR/` and `/en/`, and a single-locale dev server answers
any other path with the one document it built — so clicking "English" under
`pnpm start` reloads the Portuguese page. To click through both languages, use
`pnpm preview`: it builds every locale and serves `dist/` with
[`serve`](https://github.com/vercel/serve). The build writes a `serve.json` next
to the documents, so the preview answers `/` with the same 301 as the host
instead of the meta-refresh fallback page.

### Changing the default locale

The default locale — the one `/` redirects to, the `x-default` of the
`hreflang` set and the fallback for an unknown `LOCALE_ID` — is written in two
places:

- `i18n.sourceLocale` in `angular.json`, from which
  `scripts/write-root-redirect.mjs` generates `_redirects`, `index.html` and
  `serve.json`;
- `DEFAULT_LOCALE` in `src/app/shared/i18n/locales.ts`, the runtime mirror the
  metadata and the fallback read.

Change both together; the generated redirect files follow `angular.json` on the
next build.

### Adding or changing copy

1. Write the text in the source locale, with a custom id:
   - in a template: `i18n="@@hero.title"` (also `i18n-aria-label="@@…"` for
     attributes that screen readers read);
   - in TypeScript: `$localize`:@@whatsapp.orderMessage:Olá, tudo bem?``.
2. Run `pnpm extract-i18n`. It rewrites `src/locale/messages.xlf`, the catalog of
   everything that needs a translation.
3. Add the matching `<trans-unit>` to `src/locale/messages.en.xlf`.

A missing translation is a build error in production, so the English page can
never ship Portuguese text by accident.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
