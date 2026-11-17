import {
	afterNextRender,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input
} from "@angular/core"
import gsap from "gsap"
import { POINTER_MOTION_QUERY, setupGsap } from "../../../shared/animation/gsap"
import { listen } from "../../../shared/animation/listen"

// The button follows the cursor at full strength while the label trails behind
// for a parallax feel.
const MAGNET_STRENGTH = 0.4
const MAGNET_LABEL_STRENGTH = 0.24

// One reusable tween per property (`quickTo`) absorbs the pointer updates. The
// release is a separate, disposable tween that `pull` kills: GSAP cannot revive
// a quickTo tween once another tween's `overwrite` kills it.
const MAGNET_PULL = {
	duration: 0.4,
	ease: "power2.out"
} satisfies gsap.TweenVars

/**
 * Magnetic pull from the GSAP demo: inside the host the cursor offsets it (and
 * the label) and leaving springs everything back. Only x/y are touched, so a
 * wiggle on another directive can keep spinning.
 *
 * The pointer effects need a precise pointer: a tap emulates
 * mouseenter/mousemove without a reliable mouseleave, which would leave the
 * button stuck mid-pull.
 */
@Directive({ selector: "[appMagnetic]" })
export class Magnetic {
	readonly magnetLabel = input.required<HTMLElement>()

	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
	private readonly destroyRef = inject(DestroyRef)

	constructor() {
		afterNextRender(() => this.attach())
	}

	private attach() {
		setupGsap()

		const mm = gsap.matchMedia()

		this.destroyRef.onDestroy(() => mm.revert())

		mm.add(POINTER_MOTION_QUERY, () => {
			const button = this.host.nativeElement
			const label = this.magnetLabel()

			const buttonX = gsap.quickTo(button, "x", MAGNET_PULL)
			const buttonY = gsap.quickTo(button, "y", MAGNET_PULL)
			const labelX = gsap.quickTo(label, "x", MAGNET_PULL)
			const labelY = gsap.quickTo(label, "y", MAGNET_PULL)

			let releaseTween: gsap.core.Tween | undefined

			// Center of the button at rest. The live rect already includes the pull
			// translation, so the current x/y has to come off it — otherwise the
			// zone drifts whenever the pointer re-enters while the button is still
			// springing back.
			let center: { x: number; y: number } | undefined

			const measure = () => {
				const rect = button.getBoundingClientRect()

				return {
					x: rect.left + rect.width / 2 - Number(gsap.getProperty(button, "x")),
					y: rect.top + rect.height / 2 - Number(gsap.getProperty(button, "y"))
				}
			}

			// Scrolling or resizing moves the button under the pointer, so the
			// cached center is dropped instead of measured here: the layout is only
			// read on the next move that actually needs it.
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

			const stopPull = listen(button, "mousemove", pull)
			const stopRelease = listen(button, "mouseleave", release)
			// Scroll doesn't bubble, so listening in the capture phase on `window`
			// also catches scrollable ancestors. Both events only drop the cache.
			const stopScroll = listen(window, "scroll", invalidate, {
				capture: true,
				passive: true
			})
			const stopResize = listen(window, "resize", invalidate)

			return () => {
				stopPull()
				stopRelease()
				stopScroll()
				stopResize()
			}
		})
	}
}
