import { Directive, ElementRef, inject } from "@angular/core"
import gsap from "gsap"
import { animateInContext } from "../../../shared/animation/context"
import { MOTION_QUERY } from "../../../shared/animation/gsap"

/**
 * Wiggle loop from the GSAP demo. It starts paused so it never competes with the
 * entrance: whoever runs the reveal calls `play()` when the text lands.
 */
@Directive({ selector: "[appWiggle]", exportAs: "appWiggle" })
export class Wiggle {
	private tween: gsap.core.Tween | undefined

	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

	constructor() {
		animateInContext(() => this.animate())
	}

	play() {
		this.tween?.play()
	}

	private animate() {
		const mm = gsap.matchMedia()

		mm.add(MOTION_QUERY, () => {
			this.tween = gsap.to(this.host.nativeElement, {
				rotation: 12,
				duration: 1.5,
				repeat: -1,
				ease: "wiggle({wiggles: 8, type: easeOut})",
				paused: true
			})

			// The context reverts the tween; this only drops the stale reference.
			return () => {
				this.tween = undefined
			}
		})
	}
}
