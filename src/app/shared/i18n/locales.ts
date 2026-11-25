import { inject, LOCALE_ID } from "@angular/core"

/**
 * Locales the site is built for. The ids must match the `i18n` configuration in
 * `angular.json`, because the CLI uses them as the output directory and as the
 * `lang` attribute of the prerendered document.
 */
export type LocaleId = "pt-BR" | "en"

export type LocaleOption = {
	id: LocaleId
	/**
	 * Name of the language written in that language. Language names are never
	 * translated: someone looking for English should recognise "English" even
	 * while reading Portuguese.
	 */
	label: string
	/** Absolute path of the prerendered document for this locale. */
	path: string
}

/**
 * The locale a visitor lands on: `x-default`, the fallback for an unknown
 * `LOCALE_ID`, and the destination of the redirect the build writes for `/`.
 * It must stay equal to `i18n.sourceLocale` in `angular.json`, which is where
 * `scripts/write-root-redirect.mjs` reads it from.
 */
export const DEFAULT_LOCALE: LocaleId = "pt-BR"

export const LOCALES: readonly LocaleOption[] = [
	{ id: "pt-BR", label: "Português", path: "/pt-BR/" },
	{ id: "en", label: "English", path: "/en/" }
]

/** Resolves a locale id to its option, falling back to the default locale. */
export const localeOption = (id: string): LocaleOption =>
	LOCALES.find((locale) => locale.id === id) ??
	LOCALES.find((locale) => locale.id === DEFAULT_LOCALE) ??
	LOCALES[0]

/** The locale the current build was localized for. */
export const currentLocale = (): LocaleOption => localeOption(inject(LOCALE_ID))
