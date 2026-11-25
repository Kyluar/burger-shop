# Burger Shop

A landing page for a burger shop: the customer orders on WhatsApp and reads the
menu on a third-party digital menu.

## Language

**Locale**:
A language the site is published in. Each locale is a separate build and a
separate URL (`/pt-BR/`, `/en/`).
_Avoid_: Language setting, language mode

**Source locale**:
The locale the copy is written in before translation (`pt-BR`). Editing copy
means editing the source locale first.
_Avoid_: Default language, original language

**Default locale**:
The locale a visitor lands on at `/`, the one `x-default` points at, and the one
an unknown `LOCALE_ID` falls back to (`pt-BR`). Declared as `i18n.sourceLocale`
in `angular.json`, which the root redirect is generated from; `DEFAULT_LOCALE` in
the locale registry is the runtime mirror of it.
_Avoid_: Primary language, main language

**Translation catalog**:
The file holding the translations of one locale (`src/locale/messages.en.xlf`),
keyed by the ids declared at the source text.
_Avoid_: Dictionary, translation file, messages bundle

**Message id**:
The stable name of a piece of translated copy (`@@hero.title`). It survives copy
edits; generated ids do not.
_Avoid_: Translation key, string id
