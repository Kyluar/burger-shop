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

// `overwrite: "auto"` kills only the overlapping x/y properties of active
// tweens, so the continuous wiggle (rotation) keeps running undisturbed.
const MAGNET_PULL = {
	duration: 0.4,
	ease: "power2.out",
	overwrite: "auto"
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

			// Each button behaves as one line for the same reveal effect.
			const reveal = gsap.from(
				this.actions().nativeElement.querySelectorAll("a"),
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

			const stopMagnet = this.magnetize()

			return () => {
				for (const split of splits) split.revert()
				stopMagnet()
			}
		})
	}

	/**
	 * Magnetic pull from the GSAP demo: inside the button the cursor offsets it
	 * (and its label) and leaving springs everything back. Only x/y are touched,
	 * so the wiggle can keep spinning.
	 */
	private magnetize() {
		const button = this.orderButton().nativeElement
		const label = this.orderLabel().nativeElement

		// Measured on enter, while the button is at rest. Reading the live rect
		// mid-pull would chase the already-translated element.
		let zone = button.getBoundingClientRect()

		const measure = () => {
			zone = button.getBoundingClientRect()
		}

		// Same math as the demo's gsap.utils.mapRange(): distance from center.
		const pull = (event: MouseEvent) => {
			const dx = event.clientX - (zone.left + zone.width / 2)
			const dy = event.clientY - (zone.top + zone.height / 2)

			gsap.to(button, {
				x: dx * MAGNET_STRENGTH,
				y: dy * MAGNET_STRENGTH,
				...MAGNET_PULL
			})
			gsap.to(label, {
				x: dx * MAGNET_LABEL_STRENGTH,
				y: dy * MAGNET_LABEL_STRENGTH,
				...MAGNET_PULL
			})
		}

		const release = () => {
			gsap.to([button, label], {
				x: 0,
				y: 0,
				duration: 0.7,
				ease: "elastic.out(1, 0.4)",
				overwrite: "auto"
			})
		}

		button.addEventListener("mouseenter", measure)
		button.addEventListener("mousemove", pull)
		button.addEventListener("mouseleave", release)

		return () => {
			button.removeEventListener("mouseenter", measure)
			button.removeEventListener("mousemove", pull)
			button.removeEventListener("mouseleave", release)
		}
	}
}
