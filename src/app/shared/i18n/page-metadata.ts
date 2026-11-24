import { DOCUMENT, inject, Service } from "@angular/core"
import { Meta, Title } from "@angular/platform-browser"
import { APP_CONFIG } from "../../tokens"
import {
	currentLocale,
	DEFAULT_LOCALE,
	LOCALES,
	LocaleOption,
	localeOption
} from "./locales"

const APP_TITLE = $localize`:@@app.title:Burger Shop — Hambúrgueres artesanais`
const APP_DESCRIPTION = $localize`:@@app.description:Hambúrgueres artesanais com ingredientes premium. Peça pelo WhatsApp e conheça nosso menu digital.`

/** Open Graph expects a language and a territory, not a BCP 47 tag. */
const OG_LOCALES: Record<string, string> = {
	"pt-BR": "pt_BR",
	en: "en_US"
}

/**
 * Sets the localized title and social metadata of the document. It runs during
 * prerendering as well, so the generated HTML already carries the right tags
 * instead of waiting for the client to boot.
 *
 * The `link` elements are keyed so a second call (the client booting over the
 * prerendered markup) updates them instead of appending duplicates.
 *
 * `canonical` and `hreflang` need absolute URLs to be honoured by search
 * engines, which is why they only appear when `siteUrl` is configured. The
 * relative `canonical` emitted otherwise still resolves to the current page.
 */
@Service()
export class PageMetadata {
	private readonly document = inject(DOCUMENT)
	private readonly title = inject(Title)
	private readonly meta = inject(Meta)
	private readonly siteUrl = inject(APP_CONFIG).siteUrl?.replace(/\/+$/, "")
	private readonly locale = currentLocale()

	apply() {
		this.title.setTitle(APP_TITLE)
		this.meta.updateTag({ name: "description", content: APP_DESCRIPTION })
		this.meta.updateTag({ property: "og:type", content: "website" })
		this.meta.updateTag({ property: "og:site_name", content: "Burger Shop" })
		this.meta.updateTag({ property: "og:title", content: APP_TITLE })
		this.meta.updateTag({
			property: "og:description",
			content: APP_DESCRIPTION
		})
		this.meta.updateTag({
			property: "og:locale",
			content: OG_LOCALES[this.locale.id]
		})

		for (const other of LOCALES.filter(({ id }) => id !== this.locale.id)) {
			this.meta.updateTag({
				property: "og:locale:alternate",
				content: OG_LOCALES[other.id]
			})
		}

		this.setLink("canonical", this.locale, {
			rel: "canonical",
			absolute: Boolean(this.siteUrl)
		})

		if (!this.siteUrl) return

		this.meta.updateTag({ property: "og:url", content: this.url(this.locale) })

		for (const locale of LOCALES) {
			this.setLink(`alternate-${locale.id}`, locale, {
				rel: "alternate",
				hreflang: locale.id,
				absolute: true
			})
		}

		this.setLink("alternate-x-default", localeOption(DEFAULT_LOCALE), {
			rel: "alternate",
			hreflang: "x-default",
			absolute: true
		})
	}

	private url(locale: LocaleOption) {
		return `${this.siteUrl}${locale.path}`
	}

	private setLink(
		key: string,
		locale: LocaleOption,
		attributes: Record<string, string | boolean>
	) {
		const { absolute, ...rest } = attributes
		const selector = `link[data-i18n-link="${key}"]`
		let link = this.document.head.querySelector<HTMLLinkElement>(selector)

		if (!link) {
			link = this.document.createElement("link")
			// `dataset` is not implemented by the server DOM, so set the
			// attribute directly.
			link.setAttribute("data-i18n-link", key)
			this.document.head.appendChild(link)
		}

		link.href = absolute ? this.url(locale) : locale.path
		for (const [name, value] of Object.entries(rest)) {
			link.setAttribute(name, String(value))
		}
	}
}
