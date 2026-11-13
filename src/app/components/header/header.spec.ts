import { ComponentFixture, TestBed } from "@angular/core/testing"
import { environment } from "../../../environments/environment"
import { Header } from "./header"

describe("Header", () => {
	let component: Header
	let fixture: ComponentFixture<Header>

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [Header]
		}).compileComponents()

		fixture = TestBed.createComponent(Header)
		component = fixture.componentInstance
		await fixture.whenStable()
	})

	it("should create", () => {
		expect(component).toBeTruthy()
	})

	it("should render a WhatsApp link with the order message encoded", () => {
		const link = (
			fixture.nativeElement as HTMLElement
		).querySelector<HTMLAnchorElement>('a[href^="https://wa.me/"]')
		const phone = `${environment.countryCode}${environment.phoneNumber}`
		const message = encodeURIComponent("Olá, gostaria de fazer um pedido.")

		expect(link).toBeTruthy()
		expect(link?.href).toBe(`https://wa.me/${phone}?text=${message}`)
		expect(link?.target).toBe("_blank")
		expect(link?.rel).toBe("noopener noreferrer")
	})

	it("should label the WhatsApp link for screen readers", () => {
		const link = (
			fixture.nativeElement as HTMLElement
		).querySelector<HTMLAnchorElement>('a[href^="https://wa.me/"]')

		expect(link?.getAttribute("aria-label")).toBe(
			"WhatsApp (opens in a new tab)"
		)
	})
})
