import {
	afterNextRender,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input
} from "@angular/core"
import gsap from "gsap"
import { SplitText } from "gsap/SplitText"
import {
	LINES_FROM,
	MOTION_QUERY,
	setupGsap,
	WORDS_FROM
} from "../../../shared/animation/gsap"

export type SplitTextMode = "words" | "lines"

/**
 * Splits the host text with SplitText and reveals the units. `autoSplit`
 * re-runs the reveal whenever the text reflows into new units, including after
 * a font load or a resize.
 */
@Directive({ selector: "[appSplitTextReveal]" })
export class SplitTextReveal {
	readonly mode = input<SplitTextMode>("words", {
		alias: "appSplitTextReveal"
	})
	readonly delay = input(0.1)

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
			const mode = this.mode()

			const split = SplitText.create(this.host.nativeElement, {
				type: mode,
				autoSplit: true,
				onSplit: (self) =>
					gsap.from(mode === "words" ? self.words : self.lines, {
						...(mode === "words" ? WORDS_FROM : LINES_FROM),
						delay: this.delay()
					})
			})

			return () => split.revert()
		})
	}
}
