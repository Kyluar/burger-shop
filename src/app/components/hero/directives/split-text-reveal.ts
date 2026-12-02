import { Directive, ElementRef, inject, input } from "@angular/core"
import gsap from "gsap"
import { SplitText } from "gsap/SplitText"
import { animateInContext } from "../../../shared/animation/context"
import {
	LINES_FROM,
	MOTION_QUERY,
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
	/** Start of this stage in the entrance, in seconds. */
	readonly at = input(0)

	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

	constructor() {
		animateInContext(() => this.animate())
	}

	private animate() {
		const mm = gsap.matchMedia()

		mm.add(MOTION_QUERY, () => {
			const mode = this.mode()

			// Both the split and the entrance tween land in the active context,
			// so reverting it restores the original text markup.
			SplitText.create(this.host.nativeElement, {
				type: mode,
				autoSplit: true,
				// The default labels the host with the original string, and
				// `aria-label` is prohibited on a `p` — axe fails the page for
				// it. The split pieces are plain text, so they still read in
				// order without it.
				aria: "none",
				onSplit: (self) =>
					gsap.from(mode === "words" ? self.words : self.lines, {
						...(mode === "words" ? WORDS_FROM : LINES_FROM),
						delay: this.at()
					})
			})
		})
	}
}
