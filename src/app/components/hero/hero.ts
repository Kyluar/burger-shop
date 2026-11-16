import { NgOptimizedImage } from "@angular/common"
import {
	afterNextRender,
	Component,
	DestroyRef,
	ElementRef,
	inject,
	viewChild
} from "@angular/core"
import { MatButtonModule } from "@angular/material/button"
import gsap from "gsap"
import { SplitText } from "gsap/SplitText"
import { buildWhatsappUrl } from "../../shared/whatsapp-link"
import { APP_CONFIG } from "../../tokens"

gsap.registerPlugin(SplitText)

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
			gsap.from(this.actions().nativeElement.querySelectorAll("a"), {
				...LINES_FROM,
				delay: 1
			})

			return () => {
				for (const split of splits) split.revert()
			}
		})
	}
}
