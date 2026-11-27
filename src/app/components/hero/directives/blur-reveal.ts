import { Directive, ElementRef, inject, input } from "@angular/core"
import gsap from "gsap"
import { animateInContext } from "../../../shared/animation/context"
import { FOCUS_IN, MOTION_QUERY } from "../../../shared/animation/gsap"

/**
 * Pulls the host into focus. The blurred, scaled state comes from the
 * stylesheet, so the element is painted from the first frame instead of
 * flashing sharp and jumping back; this tween only resolves it. Reading the
 * start value from the cascade is also what lets the same tween serve every
 * breakpoint, including the one that only blurs.
 */
@Directive({ selector: "[appBlurReveal]" })
export class BlurReveal {
	/** Start of this stage in the entrance, in seconds. */
	readonly at = input(0)

	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

	constructor() {
		animateInContext(() => this.animate())
	}

	private animate() {
		const mm = gsap.matchMedia()

		mm.add(MOTION_QUERY, () => {
			gsap.to(this.host.nativeElement, {
				...FOCUS_IN,
				delay: this.at(),
				// `blur(0px)` is not `none`, so leaving it inline would keep a
				// filter on the element for the rest of the session.
				onComplete: () => gsap.set(this.host.nativeElement, { filter: "none" })
			})
		})
	}
}
