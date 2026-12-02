import { ComponentFixture, TestBed } from "@angular/core/testing"
import gsap from "gsap"
import { vi } from "vitest"
import { resetMediaState, setMediaState } from "../../../test-setup"
import { WIGGLE_EASE } from "../../shared/animation/gsap"
import { ORDER_MESSAGE } from "../../shared/i18n/messages"
import { IMAGE_PROVIDERS } from "../../shared/image-loader"
import { buildWhatsappUrl } from "../../shared/whatsapp-link"
import { APP_CONFIG, AppConfig } from "../../tokens"
import { ENTRANCE } from "./choreography"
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
 * jsdom gives `window` its own `addEventListener`, so the element listeners
 * (prototype) and the window listeners need separate spies.
 */
const spyOnListeners = (target: EventTarget) => ({
	added: vi.spyOn(target, "addEventListener"),
	removed: vi.spyOn(target, "removeEventListener")
})

/** Reads the registrations that the spy saw for `target` and `type`. */
const registry = (
	spy: { mock: { calls: unknown[][]; contexts: unknown[] } },
	target: EventTarget,
	type: string
) => {
	const handlers: unknown[] = []

	spy.mock.calls.forEach((call, index) => {
		if (spy.mock.contexts[index] === target && call[0] === type) {
			handlers.push(call[1])
		}
	})

	return handlers
}

/**
 * Start scale of the burger reveal, read from the stylesheet the test build
 * injects into the document. jsdom resolves neither media queries nor layout, so
 * `scrollHeight` and `getComputedStyle` cannot see the overflow; the declared
 * start is the only observable cause of it.
 */
const motionFigureScale = () => {
	const styles = [...document.head.querySelectorAll("style")]
		.map((style) => style.textContent ?? "")
		.join("\n")
	const rule =
		/@media \(prefers-reduced-motion: no-preference\)\s*\{([^}]*)\}/.exec(
			styles
		)?.[1]
	const match = rule ? /transform:\s*scale\(([\d.]+)\)/.exec(rule) : null

	return match ? Number(match[1]) : Number.NaN
}

describe("Hero", () => {
	let fixture: ComponentFixture<Hero>
	let elements: ReturnType<typeof spyOnListeners>
	let windowListeners: ReturnType<typeof spyOnListeners>

	const render = async () => {
		fixture = TestBed.createComponent(Hero)
		await fixture.whenStable()
		return fixture
	}

	const host = () => fixture.nativeElement as HTMLElement
	const orderButton = () =>
		host().querySelector('a[aria-label^="Pedir agora"]') as HTMLAnchorElement
	const magnetHandlers = () =>
		registry(elements.added, orderButton(), "mousemove")

	beforeEach(async () => {
		resetMediaState()

		// The listeners are registered inside `afterNextRender`, so the spies
		// have to exist before the component is created.
		elements = spyOnListeners(EventTarget.prototype)
		windowListeners = spyOnListeners(window)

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

	it("should create", async () => {
		await render()
		expect(fixture.componentInstance).toBeTruthy()
	})

	it("should render the order link pointing to WhatsApp", async () => {
		await render()
		const link = host().querySelector<HTMLAnchorElement>(
			'a[aria-label^="Pedir agora"]'
		)

		expect(link?.href).toBe(
			buildWhatsappUrl(testConfig, {
				baseUrl: testConfig.whatsappLinkBase,
				message: ORDER_MESSAGE
			})
		)
		expect(link?.target).toBe("_blank")
		expect(link?.rel).toBe("noopener noreferrer")
	})

	it("should render the menu link pointing to the digital menu", async () => {
		await render()
		const link = host().querySelector<HTMLAnchorElement>(
			'a[aria-label^="Ver o menu"]'
		)

		expect(link?.getAttribute("href")).toBe(testConfig.menuUrl)
		expect(link?.target).toBe("_blank")
		expect(link?.rel).toBe("noopener noreferrer")
	})

	it("should request the hero image from its responsive variants", async () => {
		await render()
		const image = host().querySelector<HTMLImageElement>("figure img")

		expect(image?.getAttribute("src")).toBe("hero-burger.avif")
		expect(image?.getAttribute("srcset")).toBe(
			"hero-burger-648.avif 648w, hero-burger-1024.avif 1024w, hero-burger-1448.avif 1448w, hero-burger.avif 2048w"
		)
		expect(image?.getAttribute("sizes")).toBe(
			"(min-width: 1829px) 64rem, (min-width: 1280px) 56vw, 115vw"
		)
	})

	it("should prioritize the hero image as the LCP element", async () => {
		await render()
		const image = host().querySelector<HTMLImageElement>("figure img")

		expect(image?.getAttribute("fetchpriority")).toBe("high")
		expect(image?.getAttribute("loading")).toBe("eager")
		expect(image?.getAttribute("decoding")).toBe("sync")
	})

	it("should only mark the action links as reveal targets", async () => {
		await render()
		const marked = host().querySelectorAll(".hero-actions [data-reveal-item]")

		expect(marked).toHaveLength(2)
		expect([...marked].every((element) => element.tagName === "A")).toBe(true)
	})

	it("should keep the entrance stages in order", () => {
		// The wiggle starts when the actions land, so they must still finish last.
		expect(ENTRANCE.title).toBeLessThan(ENTRANCE.copy)
		expect(ENTRANCE.copy).toBeLessThan(ENTRANCE.actions)
		// The burger joins the copy instead of following the buttons.
		expect(ENTRANCE.copy).toBeLessThan(ENTRANCE.burger)
	})

	it("should schedule the reveals from the choreography", async () => {
		setMediaState({ pointer: "fine", reducedMotion: false })
		await render()

		const copyLines = host()
			.querySelector(".hero-copy")
			?.querySelectorAll("div")
		const actions = host().querySelectorAll(".hero-actions [data-reveal-item]")
		const [copyTween] = gsap.getTweensOf(copyLines ?? [])
		const [actionsTween] = gsap.getTweensOf(actions)

		expect(copyTween?.delay()).toBe(ENTRANCE.copy)
		expect(actionsTween?.delay()).toBe(ENTRANCE.actions)
	})

	it("should schedule the burger reveal from the choreography", async () => {
		setMediaState({ pointer: "fine", reducedMotion: false })
		await render()

		const figure = host().querySelector("figure")
		const [focusTween] = gsap
			.getTweensOf(figure ?? [])
			.filter((tween) => tween.vars.filter)

		expect(focusTween?.delay()).toBe(ENTRANCE.burger)
	})

	it("should leave the burger sharp when reduced motion is preferred", async () => {
		await render()
		const figure = host().querySelector("figure")
		const focusTweens = gsap
			.getTweensOf(figure ?? [])
			.filter((tween) => tween.vars.filter)

		expect(focusTweens).toHaveLength(0)
	})

	it("should not grow the burger past its box while it is revealed", async () => {
		await render()

		const scale = motionFigureScale()

		// Growing into place is what keeps the scrollbar away: the page gives the
		// figure only 2rem of bottom padding, so a start above 1 overflows it and
		// shows the bar for the whole delay before the tween even begins.
		expect(scale).toBeGreaterThan(0)
		expect(scale).toBeLessThanOrEqual(1)
	})

	it("should keep the text static when reduced motion is preferred", async () => {
		await render()
		const title = host().querySelector(".hero-title") as HTMLElement

		expect(title.textContent?.trim()).toBe(
			"Sua Fome Pede um Hambúrguer no Capricho."
		)
		// A split title would gain wrapper elements.
		expect(title.children).toHaveLength(0)
	})

	it("should split the title into words when motion is allowed", async () => {
		setMediaState({ reducedMotion: false })
		await render()
		const title = host().querySelector(".hero-title") as HTMLElement

		expect(title.children.length).toBeGreaterThan(1)
	})

	it("should not attach the pointer effects to coarse pointers", async () => {
		setMediaState({ pointer: "coarse", reducedMotion: false })
		await render()

		expect(magnetHandlers()).toEqual([])
	})

	it("should keep the parallax offset when the pointer leaves the scene", async () => {
		setMediaState({ pointer: "fine", reducedMotion: false })
		await render()

		const scene = host().querySelector("section") as HTMLElement

		// No release listener: resetting while the cursor is still on screen (it
		// just moved over the header) is the jump the freeze replaces.
		expect(registry(elements.added, scene, "pointermove")).toHaveLength(1)
		expect(registry(elements.added, scene, "pointerleave")).toEqual([])
	})

	it("should attach the magnet to the order button for fine pointers", async () => {
		setMediaState({ pointer: "fine", reducedMotion: false })
		await render()

		expect(magnetHandlers()).toHaveLength(1)
	})

	it("should run the wiggle with the registered ease", async () => {
		setMediaState({ pointer: "fine", reducedMotion: false })
		await render()

		const wiggle = gsap
			.getTweensOf(orderButton())
			.find((tween) => tween.vars.ease === WIGGLE_EASE)

		expect(wiggle).toBeDefined()
		expect(typeof gsap.parseEase(WIGGLE_EASE)).toBe("function")
	})

	it("should keep the magnet pulling after a release", async () => {
		setMediaState({ pointer: "fine", reducedMotion: false })
		await render()

		const button = orderButton()

		// jsdom has no layout, so the center comes from a stub. `measure()` only
		// reads left/top/width/height.
		vi.spyOn(button, "getBoundingClientRect").mockReturnValue({
			left: 100,
			top: 100,
			width: 200,
			height: 50,
			right: 300,
			bottom: 150,
			x: 100,
			y: 100,
			toJSON: () => ({})
		} as DOMRect)

		button.dispatchEvent(
			new MouseEvent("mousemove", { clientX: 420, clientY: 180 })
		)

		// The two tweens that `quickTo` created for x and y.
		const pulling = gsap.getTweensOf(button).filter((tween) => tween.isActive())

		expect(pulling).toHaveLength(2)

		const beforeRelease = new Set(gsap.getTweensOf(button))

		button.dispatchEvent(new MouseEvent("mouseleave"))

		// The release is the tween created by leaving. Rendering it forward by a
		// few milliseconds is what a frame would do, and it is when `overwrite`
		// runs: the regression killed the `quickTo` tweens here, and `quickTo`
		// cannot revive them.
		const release = gsap
			.getTweensOf(button)
			.find((tween) => !beforeRelease.has(tween))

		expect(release).toBeDefined()
		release?.time(0.01)

		button.dispatchEvent(
			new MouseEvent("mousemove", { clientX: 400, clientY: 160 })
		)

		for (const tween of pulling) {
			expect(gsap.getTweensOf(button)).toContain(tween)
			// Killed tweens can be re-added by `resetTo` and still sit in the
			// timeline; only an active one means the button moves again.
			expect(tween.isActive()).toBe(true)
		}
	})

	it("should revert the tweens and the split markup when destroyed", async () => {
		setMediaState({ pointer: "fine", reducedMotion: false })
		await render()

		const figure = host().querySelector("figure") as HTMLElement
		const title = host().querySelector(".hero-title") as HTMLElement

		// `quickTo` creates its tween up front, and the split wraps every word.
		expect(gsap.getTweensOf(figure).length).toBeGreaterThan(0)
		expect(title.children.length).toBeGreaterThan(1)

		fixture.destroy()

		expect(gsap.getTweensOf(figure)).toHaveLength(0)

		const restored = host().querySelector(".hero-title") as HTMLElement
		expect(restored.children).toHaveLength(0)
		expect(restored.textContent?.trim()).toBe(
			"Sua Fome Pede um Hambúrguer no Capricho."
		)
	})

	it("should remove every listener it adds when destroyed", async () => {
		setMediaState({ pointer: "fine", reducedMotion: false })
		await render()

		const scene = host().querySelector("section") as HTMLElement
		const button = orderButton()
		const elementTargets: Array<[EventTarget, string]> = [
			[scene, "pointermove"],
			[button, "mousemove"],
			[button, "mouseleave"]
		]
		const documentTypes = ["visibilitychange"]
		const windowTypes = ["scroll", "resize"]

		fixture.destroy()

		for (const [target, type] of elementTargets) {
			const registered = registry(elements.added, target, type)
			const released = registry(elements.removed, target, type)

			expect(registered.length, `${type} was never registered`).toBeGreaterThan(
				0
			)
			for (const handler of registered) {
				expect(released, `${type} was left behind`).toContain(handler)
			}
		}

		for (const type of windowTypes) {
			const registered = registry(windowListeners.added, window, type)
			const released = registry(windowListeners.removed, window, type)

			expect(registered.length, `${type} was never registered`).toBeGreaterThan(
				0
			)
			for (const handler of registered) {
				expect(released, `${type} was left behind`).toContain(handler)
			}
		}

		for (const type of documentTypes) {
			const registered = registry(elements.added, document, type)
			const released = registry(elements.removed, document, type)

			expect(registered.length, `${type} was never registered`).toBeGreaterThan(
				0
			)
			for (const handler of registered) {
				expect(released, `${type} was left behind`).toContain(handler)
			}
		}
	})
})
