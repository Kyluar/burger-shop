import { NgOptimizedImage } from "@angular/common"
import {
	afterNextRender,
	Component,
	DestroyRef,
	ElementRef,
	inject,
	Signal,
	viewChild
} from "@angular/core"
import { MatButtonModule } from "@angular/material/button"
import gsap from "gsap"
import { CustomEase } from "gsap/CustomEase"
import { CustomWiggle } from "gsap/CustomWiggle"
import { SplitText } from "gsap/SplitText"
import { buildWhatsappUrl } from "../../shared/whatsapp-link"
import { APP_CONFIG } from "../../tokens"

gsap.registerPlugin(SplitText, CustomEase, CustomWiggle)

const WORDS_FROM = {
	y: -100,
	opacity: 0,
	rotation: "random(-80, 80)",
	duration: 1,
	ease: "back",
	stagger: 0.15
} satisfies gsap.TweenVars

const LINES_FROM = {
	rotationX: -100,
	transformOrigin: "50% 50% -160px",
	opacity: 0,
	duration: 1,
	ease: "power3",
	stagger: 0.25
} satisfies gsap.TweenVars

// Magnetic demo: the button follows the cursor at full strength while the
// label trails behind for a parallax feel.
const MAGNET_STRENGTH = 0.4
const MAGNET_LABEL_STRENGTH = 0.24

// One reusable tween per property (`quickTo`) absorbs the pointer updates. The
// release is a separate, disposable tween that `pull` kills: GSAP cannot revive
// a quickTo tween once another tween's `overwrite` kills it.
const MAGNET_PULL = {
	duration: 0.4,
	ease: "power2.out"
} satisfies gsap.TweenVars

// Mouse parallax: `quickTo` reuses one tween per property instead of creating
// a new tween on every pointermove, which keeps the effect at 60fps.
const PARALLAX_TWEEN = {
	duration: 0.8,
	ease: "power3.out"
} satisfies gsap.TweenVars

@Component({
	imports: [NgOptimizedImage, MatButtonModule],
	selector: "app-hero",
	styleUrl: "./hero.scss",
	templateUrl: "./hero.html"
})
export class Hero {
	private readonly config = inject(APP_CONFIG)
	private readonly destroyRef = inject(DestroyRef)
	private readonly title = viewChild.required<ElementRef<HTMLElement>>("title")
	private readonly copy = viewChild.required<ElementRef<HTMLElement>>("copy")
	private readonly actions =
		viewChild.required<ElementRef<HTMLElement>>("actions")
	private readonly scene = viewChild.required<ElementRef<HTMLElement>>("scene")
	private readonly article =
		viewChild.required<ElementRef<HTMLElement>>("article")
	private readonly figure =
		viewChild.required<ElementRef<HTMLElement>>("figure")
	private readonly orderButton: Signal<ElementRef<HTMLAnchorElement>> =
		// `matButton` makes the ref resolve to the MatButton directive, so read
		// the host ElementRef explicitly.
		viewChild.required("orderButton", { read: ElementRef })
	private readonly orderLabel =
		viewChild.required<ElementRef<HTMLElement>>("orderLabel")

	protected readonly whatsappUrl = buildWhatsappUrl(this.config, {
		baseUrl: this.config.whatsappLinkBase
	})
	protected readonly menuUrl = this.config.menuUrl

	constructor() {
		afterNextRender(() => this.animate())
	}

	/** Splits the copy into units and reveals them, matching the SplitText demo. */
	private animate() {
		const mm = gsap.matchMedia()

		this.destroyRef.onDestroy(() => mm.revert())

		mm.add("(prefers-reduced-motion: no-preference)", () => {
			const splits = [
				SplitText.create(this.title().nativeElement, {
					type: "words",
					autoSplit: true,
					onSplit: (split) =>
						gsap.from(split.words, { ...WORDS_FROM, delay: 0.1 })
				}),
				SplitText.create(this.copy().nativeElement, {
					type: "lines",
					autoSplit: true,
					onSplit: (split) =>
						gsap.from(split.lines, { ...LINES_FROM, delay: 0.5 })
				})
			]

			// Each button behaves as one line for the same reveal effect. The
			// attribute marks the targets explicitly: a new link inside `actions`
			// stays out of the entrance unless it opts in.
			const reveal = gsap.from(
				this.actions().nativeElement.querySelectorAll("[data-reveal-item]"),
				{
					...LINES_FROM,
					delay: 1
				}
			)

			// Wiggle loop from the demo, started once the reveal is done so both
			// don't compete for the entrance.
			const wiggle = gsap.to(this.orderButton().nativeElement, {
				rotation: 12,
				duration: 1.5,
				repeat: -1,
				ease: "wiggle({wiggles: 8, type: easeOut})",
				paused: true
			})
			reveal.eventCallback("onComplete", () => wiggle.play())

			return () => {
				for (const split of splits) split.revert()
			}
		})

		// The pointer-driven effects need a precise pointer: a tap emulates
		// mouseenter/mousemove without a reliable mouseleave, which would leave
		// the button stuck mid-pull. Both are skipped for reduced-motion users.
		mm.add(
			"(pointer: fine) and (prefers-reduced-motion: no-preference)",
			() => {
				const stopParallax = this.parallax()
				const stopMagnet = this.magnetize()

				return () => {
					stopParallax()
					stopMagnet()
				}
			}
		)
	}

	/**
	 * Mouse parallax: maps the cursor position (normalized to -0.5..0.5) onto
	 * each layer's own depth. Built on `quickTo` so a single reusable tween per
	 * property absorbs the high-frequency pointer updates.
	 */
	private parallax() {
		const layers = [
			// Foreground: the burger image follows the cursor.
			{
				element: this.figure().nativeElement,
				depth: { x: 34, y: 26 }
			},
			// Background: the copy drifts the opposite way for depth.
			{
				element: this.article().nativeElement,
				depth: { x: -12, y: -10 }
			}
		].map((layer) => ({
			...layer,
			xTo: gsap.quickTo(layer.element, "x", PARALLAX_TWEEN),
			yTo: gsap.quickTo(layer.element, "y", PARALLAX_TWEEN)
		}))

		const move = (event: PointerEvent) => {
			const offsetX = event.clientX / window.innerWidth - 0.5
			const offsetY = event.clientY / window.innerHeight - 0.5

			for (const layer of layers) {
				layer.xTo(offsetX * layer.depth.x)
				layer.yTo(offsetY * layer.depth.y)
			}
		}

		const reset = () => {
			for (const layer of layers) {
				layer.xTo(0)
				layer.yTo(0)
			}
		}

		// Scoped to the hero: no work while the pointer is elsewhere on the page.
		// `passive` keeps scrolling smooth.
		const scene = this.scene().nativeElement
		scene.addEventListener("pointermove", move, { passive: true })
		scene.addEventListener("pointerleave", reset)
		window.addEventListener("blur", reset)

		return () => {
			scene.removeEventListener("pointermove", move)
			scene.removeEventListener("pointerleave", reset)
			window.removeEventListener("blur", reset)
		}
	}

	/**
	 * Magnetic pull from the GSAP demo: inside the button the cursor offsets it
	 * (and its label) and leaving springs everything back. Only x/y are touched,
	 * so the wiggle can keep spinning.
	 */
	private magnetize() {
		const button = this.orderButton().nativeElement
		const label = this.orderLabel().nativeElement

		// One reusable tween per property, so pointermove never allocates a new
		// tween. The release is the disposable side: `pull` kills it, never the
		// other way around (GSAP cannot revive a quickTo tween that dies).
		const buttonX = gsap.quickTo(button, "x", MAGNET_PULL)
		const buttonY = gsap.quickTo(button, "y", MAGNET_PULL)
		const labelX = gsap.quickTo(label, "x", MAGNET_PULL)
		const labelY = gsap.quickTo(label, "y", MAGNET_PULL)

		let releaseTween: gsap.core.Tween | undefined

		// Center of the button at rest. The live rect already includes the pull
		// translation, so the current x/y has to come off it — otherwise the zone
		// drifts whenever the pointer re-enters while the button is still
		// springing back.
		let center: { x: number; y: number } | undefined

		const measure = () => {
			const rect = button.getBoundingClientRect()

			return {
				x: rect.left + rect.width / 2 - Number(gsap.getProperty(button, "x")),
				y: rect.top + rect.height / 2 - Number(gsap.getProperty(button, "y"))
			}
		}

		// Scrolling or resizing moves the button under the pointer, so the cached
		// center is dropped instead of measured here: the layout is only read on
		// the next move that actually needs it.
		const invalidate = () => {
			center = undefined
		}

		// Same math as the demo's gsap.utils.mapRange(): distance from center.
		const pull = (event: MouseEvent) => {
			center ??= measure()

			const dx = event.clientX - center.x
			const dy = event.clientY - center.y

			// A pull supersedes any release still in flight.
			releaseTween?.kill()

			buttonX(dx * MAGNET_STRENGTH)
			buttonY(dy * MAGNET_STRENGTH)
			labelX(dx * MAGNET_LABEL_STRENGTH)
			labelY(dy * MAGNET_LABEL_STRENGTH)
		}

		const release = () => {
			releaseTween = gsap.to([button, label], {
				x: 0,
				y: 0,
				duration: 0.7,
				ease: "elastic.out(1, 0.4)"
			})
		}

		button.addEventListener("mousemove", pull)
		button.addEventListener("mouseleave", release)
		// Scroll doesn't bubble, so listening in the capture phase on `window`
		// also catches scrollable ancestors. Both events only drop the cache.
		window.addEventListener("scroll", invalidate, {
			capture: true,
			passive: true
		})
		window.addEventListener("resize", invalidate)

		return () => {
			button.removeEventListener("mousemove", pull)
			button.removeEventListener("mouseleave", release)
			window.removeEventListener("scroll", invalidate, { capture: true })
			window.removeEventListener("resize", invalidate)
		}
	}
}
