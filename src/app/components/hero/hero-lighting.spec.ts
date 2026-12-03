import { ComponentFixture, TestBed } from "@angular/core/testing"
import { resetMediaState } from "../../../test-setup"
import { IMAGE_PROVIDERS } from "../../shared/image-loader"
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

/**
 * The rim is a static visual effect, so jsdom can check none of its geometry: it
 * has no layout engine and cannot resolve `mask-composite`, `container-type` or
 * the silhouette. What it can check is the contract the effect stands on — where
 * the layers live, what the mask points at, and the declarations that broke
 * while the effect was being put together.
 */
describe("Hero rim light", () => {
	let fixture: ComponentFixture<Hero>

	const render = async () => {
		fixture = TestBed.createComponent(Hero)
		await fixture.whenStable()
	}

	const host = () => fixture.nativeElement as HTMLElement
	const figure = () => host().querySelector("figure") as HTMLElement
	const image = () => host().querySelector("figure > img") as HTMLImageElement
	const frame = () =>
		figure().querySelector(":scope > .hero-rim-frame") as HTMLElement

	/**
	 * The component stylesheet, flattened: the test build injects it into the
	 * document next to the global one, and its text is the only way to read a
	 * declaration jsdom cannot compute. The `hero-rim-frame` selector identifies
	 * it, which keeps the global sheet from answering for it.
	 */
	const css = () => {
		const sheet = [...document.head.querySelectorAll("style")].find((style) =>
			(style.textContent ?? "").includes(".hero-rim-frame")
		)

		return (sheet?.textContent ?? "").replace(/\s+/g, " ")
	}

	/** Every leaf rule of the stylesheet, split from its declarations. */
	const rules = () =>
		[...css().matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
			selector: selector.trim(),
			body: body.trim()
		}))

	/**
	 * The first rule whose selector matches. The `\[` keeps `.hero-rim` from
	 * matching `.hero-rim-frame`: every scoped selector is followed by the
	 * component's attribute, so it is a reliable terminator.
	 */
	const rule = (selector: RegExp) =>
		rules().find((candidate) => selector.test(candidate.selector))

	const figureRule = () => rule(/^figure\[/)
	const imageRule = () => rule(/> img\[/)
	const frameRule = () => rule(/\.hero-rim-frame\[/)
	const ridgeRule = () => rule(/\.hero-rim\[/)

	beforeEach(async () => {
		resetMediaState()

		await TestBed.configureTestingModule({
			imports: [Hero],
			providers: [
				{ provide: APP_CONFIG, useValue: testConfig },
				...IMAGE_PROVIDERS
			]
		}).compileComponents()
	})

	afterEach(() => {
		vi.restoreAllMocks()
		resetMediaState()
	})

	it("should paint one decorative layer above the image", async () => {
		await render()

		expect(figure().querySelectorAll("[aria-hidden='true']")).toHaveLength(1)
		expect(frame().children).toHaveLength(1)
		expect(frame().firstElementChild?.className).toBe("hero-rim")
		// The ring is light sitting on the cutout, so it has to come after it.
		expect(
			image().compareDocumentPosition(frame()) &
				Node.DOCUMENT_POSITION_FOLLOWING
		).toBeTruthy()
	})

	it("should mask the rim with the image the hero loads", async () => {
		await render()

		// Any other candidate would be a second download and could drift from
		// the silhouette the visitor sees.
		expect(figure().style.getPropertyValue("--hero-burger-mask")).toContain(
			image().getAttribute("src") as string
		)
		expect(ridgeRule()?.body).toContain("mask-image: var(--hero-burger-mask)")
	})

	it("should cut the ring out of the alpha instead of painting a glow", async () => {
		await render()

		// Two copies of the alpha and `exclude` leave the ring alone; without it
		// the whole cutout fills with a flat wash.
		expect(ridgeRule()?.body).toContain("mask-composite: exclude")
	})

	it("should draw the halo from the image's own shadow", async () => {
		await render()

		// `drop-shadow` follows the droplets; a gradient behind the burger could
		// not.
		expect(imageRule()?.body).toContain("drop-shadow(")
	})

	it("should keep the light behind the header", async () => {
		await render()

		// The layers live inside the figure, and the figure is the only thing
		// below the header; that is what keeps the effect off the bar.
		expect(figureRule()?.body).toContain("z-index: -1")
		expect(figure().contains(frame())).toBe(true)
	})

	it("should measure the rim against the box the image paints in", async () => {
		await render()

		// `object-fit: contain` letterboxes the image, so the ring cannot be
		// anchored to the figure: it uses the rendered box exposed as `cq`.
		expect(figureRule()?.body).toContain("container-type: size")
		expect(frameRule()?.body).toContain("100cqw")
	})

	it("should clip the stacked layout at the section, not at the band", async () => {
		await render()

		const cropped = rules().filter((candidate) =>
			candidate.body.includes("overflow:")
		)

		// The band is 2.5:1 and the light has to spill past its top edge, so the
		// crop moved up to the section — which ends with the viewport, so the
		// overflow cannot grow the page. Clipping the figure sliced the halo.
		expect(cropped).toHaveLength(1)
		expect(cropped[0].selector).toContain("section")
		expect(cropped[0].body).toContain("overflow: clip")
	})
})
