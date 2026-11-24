import { DOCUMENT, LOCALE_ID } from "@angular/core"
import { TestBed } from "@angular/core/testing"
import { Meta, Title } from "@angular/platform-browser"
import { APP_CONFIG, AppConfig } from "../../tokens"
import { PageMetadata } from "./page-metadata"

const testConfig: AppConfig = {
	nodeEnv: "production",
	countryCode: "55",
	phoneNumber: "43996025699",
	instagramUrl: "https://www.instagram.com/burger-shop",
	menuUrl: "https://cardapio.example.com",
	whatsappLinkBase: "https://wa.me"
}

let document: Document

/** Applies the metadata for one build locale, as the app does at startup. */
const create = (config: Partial<AppConfig> = {}, localeId = "pt-BR") => {
	TestBed.configureTestingModule({
		providers: [
			{ provide: APP_CONFIG, useValue: { ...testConfig, ...config } },
			{ provide: LOCALE_ID, useValue: localeId }
		]
	})

	document = TestBed.inject(DOCUMENT)
	TestBed.inject(PageMetadata).apply()
}

const link = (key: string) =>
	document.head.querySelector(
		`link[data-i18n-link="${key}"]`
	) as HTMLLinkElement | null

describe("PageMetadata", () => {
	afterEach(() => {
		for (const element of document?.head.querySelectorAll(
			"link[data-i18n-link], meta[property]"
		) ?? []) {
			element.remove()
		}
		TestBed.resetTestingModule()
	})

	it("should set the localized title and description", () => {
		create()

		expect(TestBed.inject(Title).getTitle()).toBe(
			"Burger Shop — Hambúrgueres artesanais"
		)
		expect(
			TestBed.inject(Meta).getTag('name="description"')?.content
		).toContain("Hambúrgueres artesanais")
	})

	it("should switch the social metadata with the build locale", () => {
		create({}, "en")

		expect(TestBed.inject(Meta).getTag('property="og:locale"')?.content).toBe(
			"en_US"
		)
		expect(
			TestBed.inject(Meta).getTag('property="og:locale:alternate"')?.content
		).toBe("pt_BR")
	})

	it("should keep the canonical relative while the origin is unknown", () => {
		create()

		expect(link("canonical")?.getAttribute("href")).toBe("/pt-BR/")
		expect(link("alternate-en")).toBeNull()
		expect(TestBed.inject(Meta).getTag('property="og:url"')).toBeNull()
	})

	it("should emit absolute canonical and hreflang links when the origin is set", () => {
		create({ siteUrl: "https://burger.example/" }, "en")

		expect(link("canonical")?.href).toBe("https://burger.example/en/")
		expect(link("alternate-pt-BR")?.getAttribute("hreflang")).toBe("pt-BR")
		expect(link("alternate-pt-BR")?.getAttribute("href")).toBe(
			"https://burger.example/pt-BR/"
		)
		expect(link("alternate-x-default")?.getAttribute("href")).toBe(
			"https://burger.example/pt-BR/"
		)
		expect(TestBed.inject(Meta).getTag('property="og:url"')?.content).toBe(
			"https://burger.example/en/"
		)
	})

	it("should update the tags instead of duplicating them on a second call", () => {
		create({ siteUrl: "https://burger.example" })
		TestBed.inject(PageMetadata).apply()

		expect(
			document.head.querySelectorAll('link[rel="canonical"]')
		).toHaveLength(1)
		expect(
			document.head.querySelectorAll('meta[property="og:title"]')
		).toHaveLength(1)
	})
})
