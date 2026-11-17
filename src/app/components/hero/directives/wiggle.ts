import {
	afterNextRender,
	DestroyRef,
	Directive,
	ElementRef,
	inject
} from "@angular/core"
import gsap from "gsap"
import { MOTION_QUERY, setupGsap } from "../../../shared/animation/gsap"

/**
 * Wiggle loop from the GSAP demo. It starts paused so it never competes with the
 * entrance: whoever runs the reveal calls `play()` when the text lands.
 */
@Directive({ selector: "[appWiggle]", exportAs: "appWiggle" })
export class Wiggle {
	private tween: gsap.core.Tween | undefined

	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
	private readonly destroyRef = inject(DestroyRef)

	constructor() {
		afterNextRender(() => this.attach())
	}

	play() {
		this.tween?.play()
	}

	private attach() {
		setupGsap()

		const mm = gsap.matchMedia()

		this.destroyRef.onDestroy(() => mm.revert())

		mm.add(MOTION_QUERY, () => {
			this.tween = gsap.to(this.host.nativeElement, {
				rotation: 12,
				duration: 1.5,
				repeat: -1,
				ease: "wiggle({wiggles: 8, type: easeOut})",
				paused: true
			})

			return () => {
				this.tween = undefined
			}
		})
	}
}
