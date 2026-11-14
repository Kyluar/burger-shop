import { ComponentFixture, TestBed } from "@angular/core/testing"
import { buildWhatsappUrl } from "../../shared/whatsapp-link"
import { APP_CONFIG, AppConfig } from "../../tokens"
import { Hero } from "./hero"

const testConfig: AppConfig = {
	nodeEnv: "production",
	countryCode: "55",
	phoneNumber: "43996025699",
	instagramUrl: "https://www.instagram.com/burger-shop",
	menuUrl: "https://cardapio.example.com",
	whatsappLinkBase: "https://wa.me"
}

describe("Hero", () => {
	let fixture: ComponentFixture<Hero>

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [Hero],
			providers: [{ provide: APP_CONFIG, useValue: testConfig }]
		}).compileComponents()

		fixture = TestBed.createComponent(Hero)
		await fixture.whenStable()
	})

	it("should create", () => {
		expect(fixture.componentInstance).toBeTruthy()
	})

	it("should render the order link pointing to WhatsApp", () => {
		const link = (
			fixture.nativeElement as HTMLElement
		).querySelector<HTMLAnchorElement>('a[aria-label^="Order Now"]')

		expect(link?.href).toBe(
			buildWhatsappUrl(testConfig, { baseUrl: testConfig.whatsappLinkBase })
		)
		expect(link?.target).toBe("_blank")
		expect(link?.rel).toBe("noopener noreferrer")
	})

	it("should render the menu link pointing to the digital menu", () => {
		const link = (
			fixture.nativeElement as HTMLElement
		).querySelector<HTMLAnchorElement>('a[aria-label^="View Menu"]')

		expect(link?.getAttribute("href")).toBe(testConfig.menuUrl)
		expect(link?.target).toBe("_blank")
		expect(link?.rel).toBe("noopener noreferrer")
	})
})
