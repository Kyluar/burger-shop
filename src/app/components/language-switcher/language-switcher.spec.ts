import { LOCALE_ID } from "@angular/core"
import { ComponentFixture, TestBed } from "@angular/core/testing"
import { LOCALES } from "../../shared/i18n/locales"
import { LanguageSwitcher } from "./language-switcher"

describe("LanguageSwitcher", () => {
	let fixture: ComponentFixture<LanguageSwitcher>

	const host = () => fixture.nativeElement as HTMLElement
	const trigger = () => host().querySelector<HTMLButtonElement>("button")

	const create = async (localeId = "pt-BR") => {
		await TestBed.configureTestingModule({
			imports: [LanguageSwitcher],
			providers: [{ provide: LOCALE_ID, useValue: localeId }]
		}).compileComponents()

		fixture = TestBed.createComponent(LanguageSwitcher)
		await fixture.whenStable()
	}

	it("should announce the current language in the trigger label", async () => {
		await create("pt-BR")

		expect(trigger()?.getAttribute("aria-label")).toBe(
			"Idioma: Português. Alterar idioma"
		)
	})

	it("should follow the locale the build was made for", async () => {
		await create("en")

		expect(trigger()?.getAttribute("aria-label")).toBe(
			"Idioma: English. Alterar idioma"
		)
	})

	it("should link to the prerendered document of every locale", async () => {
		await create("pt-BR")

		trigger()?.click()
		await fixture.whenStable()

		const links = [
			...document.querySelectorAll<HTMLAnchorElement>(
				".mat-mdc-menu-panel a[mat-menu-item]"
			)
		]

		expect(links.map((link) => link.getAttribute("href"))).toEqual(
			LOCALES.map((locale) => locale.path)
		)
		expect(links.map((link) => link.getAttribute("hreflang"))).toEqual(
			LOCALES.map((locale) => locale.id)
		)
	})

	it("should mark the current language in the menu", async () => {
		await create("pt-BR")

		trigger()?.click()
		await fixture.whenStable()

		const current = document.querySelector<HTMLAnchorElement>(
			".mat-mdc-menu-panel a[aria-current]"
		)

		expect(current?.getAttribute("hreflang")).toBe("pt-BR")
	})
})
