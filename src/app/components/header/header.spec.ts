import { ComponentFixture, TestBed } from "@angular/core/testing"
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
			buildWhatsappUrl(testConfig, { baseUrl: testConfig.whatsappLinkBase })
		)
		expect(link?.target).toBe("_blank")
		expect(link?.rel).toBe("noopener noreferrer")
	})

	it("should label the WhatsApp link for screen readers", () => {
		const link = (
			fixture.nativeElement as HTMLElement
		).querySelector<HTMLAnchorElement>('a[aria-label^="WhatsApp"]')

		expect(link?.getAttribute("aria-label")).toBe(
			"WhatsApp (opens in a new tab)"
		)
	})
})
