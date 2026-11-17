import {
	afterNextRender,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	output
} from "@angular/core"
import gsap from "gsap"
import {
	LINES_FROM,
	MOTION_QUERY,
	setupGsap
} from "../../../shared/animation/gsap"

/**
 * Reveals the children marked with `data-reveal-item` as if each one were a
 * line of text. The attribute is explicit on purpose: a new element inside the
 * group stays out of the entrance unless it opts in.
 */
@Directive({ selector: "[appRevealItems]" })
export class RevealItems {
	/** Emitted once the last item lands. */
	readonly revealed = output<void>()

	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
	private readonly destroyRef = inject(DestroyRef)

	constructor() {
		afterNextRender(() => this.attach())
	}

	private attach() {
		setupGsap()

		const mm = gsap.matchMedia()

		this.destroyRef.onDestroy(() => mm.revert())

		mm.add(MOTION_QUERY, () => {
			const tween = gsap.from(
				this.host.nativeElement.querySelectorAll("[data-reveal-item]"),
				{ ...LINES_FROM, delay: 1 }
			)

			tween.eventCallback("onComplete", () => this.revealed.emit())
		})
	}
}
