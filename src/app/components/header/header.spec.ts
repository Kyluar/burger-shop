import { ComponentFixture, TestBed } from "@angular/core/testing"
import { ORDER_MESSAGE } from "../../shared/i18n/messages"
import { buildWhatsappUrl } from "../../shared/whatsapp-link"
import { APP_CONFIG, AppConfig } from "../../tokens"
import { Header } from "./header"

const testConfig: AppConfig = {
	nodeEnv: "production",
	countryCode: "55",
	phoneNumber: "43996025699",
	instagramUrl: "https://www.instagram.com/burger-shop",
	menuUrl: "https://cardapio.example.com",
	whatsappLinkBase: "https://wa.me"
}

describe("Header", () => {
	let fixture: ComponentFixture<Header>

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [Header],
			providers: [{ provide: APP_CONFIG, useValue: testConfig }]
		}).compileComponents()

		fixture = TestBed.createComponent(Header)
		await fixture.whenStable()
	})

	it("should create", () => {
		expect(fixture.componentInstance).toBeTruthy()
	})

	it("should render a WhatsApp link with the order message encoded", () => {
		const link = (
			fixture.nativeElement as HTMLElement
		).querySelector<HTMLAnchorElement>('a[aria-label^="WhatsApp"]')

		expect(link?.href).toBe(
			buildWhatsappUrl(testConfig, {
				baseUrl: testConfig.whatsappLinkBase,
				message: ORDER_MESSAGE
			})
		)
		expect(link?.target).toBe("_blank")
		expect(link?.rel).toBe("noopener noreferrer")
	})

	it("should render an Instagram link", () => {
		const link = (
			fixture.nativeElement as HTMLElement
		).querySelector<HTMLAnchorElement>('a[aria-label^="Instagram"]')

		expect(link?.getAttribute("href")).toBe(testConfig.instagramUrl)
		expect(link?.target).toBe("_blank")
		expect(link?.rel).toBe("noopener noreferrer")
	})

	it("should render the logo with intrinsic dimensions to avoid layout shift", () => {
		const logo = (
			fixture.nativeElement as HTMLElement
		).querySelector<HTMLImageElement>('img[alt="Burger Shop"]')

		expect(logo?.getAttribute("src")).toBe("favicon.svg")
		expect(logo?.getAttribute("width")).toBe("50")
		expect(logo?.getAttribute("height")).toBe("50")
	})

	it("should label external links for screen readers", () => {
		const links = (
			fixture.nativeElement as HTMLElement
		).querySelectorAll<HTMLAnchorElement>('a[target="_blank"]')

		expect([...links].map((link) => link.getAttribute("aria-label"))).toEqual([
			"WhatsApp (abre em uma nova aba)",
			"Instagram (abre em uma nova aba)"
		])
	})
})
