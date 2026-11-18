import { Directive, ElementRef, inject, input, output } from "@angular/core"
import gsap from "gsap"
import { animateInContext } from "../../../shared/animation/context"
import { LINES_FROM, MOTION_QUERY } from "../../../shared/animation/gsap"

/**
 * Reveals the children marked with `data-reveal-item` as if each one were a
 * line of text. The attribute is explicit on purpose: a new element inside the
 * group stays out of the entrance unless it opts in.
 */
@Directive({ selector: "[appRevealItems]" })
export class RevealItems {
	/** Start of this stage in the entrance, in seconds. */
	readonly at = input(0)

	/** Emitted once the last item lands. */
	readonly revealed = output<void>()

	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

	constructor() {
		animateInContext(() => this.animate())
	}

	private animate() {
		const mm = gsap.matchMedia()

		mm.add(MOTION_QUERY, () => {
			const tween = gsap.from(
				this.host.nativeElement.querySelectorAll("[data-reveal-item]"),
				{ ...LINES_FROM, delay: this.at() }
			)

			tween.eventCallback("onComplete", () => this.revealed.emit())
		})
	}
}
