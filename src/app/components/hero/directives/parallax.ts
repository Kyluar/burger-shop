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

export type ParallaxDepth = { x: number; y: number }

// `quickTo` reuses one tween per property instead of creating a new tween on
// every pointermove, which keeps the effect at 60fps.
const PARALLAX_TWEEN = {
	duration: 0.8,
	ease: "power3.out"
} satisfies gsap.TweenVars

/** Marks a layer that the scene moves with the pointer. */
@Directive({ selector: "[appParallaxLayer]" })
export class ParallaxLayer {
	readonly depth = input.required<ParallaxDepth>()
	readonly element = inject<ElementRef<HTMLElement>>(ElementRef)

	constructor() {
		inject(Parallax).register(this)
	}
}

/**
 * Mouse parallax: maps the cursor position (normalized to -0.5..0.5) onto each
 * layer's own depth. Scoped to the host, so there is no work while the pointer
 * is elsewhere on the page.
 */
@Directive({ selector: "[appParallax]" })
export class Parallax {
	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
	private readonly destroyRef = inject(DestroyRef)
	// Filled by the layers themselves, in template order.
	private readonly layers: ParallaxLayer[] = []

	constructor() {
		afterNextRender(() => this.attach())
	}

	register(layer: ParallaxLayer) {
		this.layers.push(layer)
	}

	private attach() {
		setupGsap()

		const mm = gsap.matchMedia()

		this.destroyRef.onDestroy(() => mm.revert())

		mm.add(POINTER_MOTION_QUERY, () => {
			const layers = this.layers.map((layer) => ({
				depth: layer.depth(),
				xTo: gsap.quickTo(layer.element.nativeElement, "x", PARALLAX_TWEEN),
				yTo: gsap.quickTo(layer.element.nativeElement, "y", PARALLAX_TWEEN)
			}))

			const move = (event: PointerEvent) => {
				const offsetX = event.clientX / window.innerWidth - 0.5
				const offsetY = event.clientY / window.innerHeight - 0.5

				for (const layer of layers) {
					layer.xTo(offsetX * layer.depth.x)
					layer.yTo(offsetY * layer.depth.y)
				}
			}

			const reset = () => {
				for (const layer of layers) {
					layer.xTo(0)
					layer.yTo(0)
				}
			}

			const stopMove = listen(this.host.nativeElement, "pointermove", move, {
				passive: true
			})
			const stopLeave = listen(this.host.nativeElement, "pointerleave", reset)
			const stopBlur = listen(window, "blur", reset)

			return () => {
				stopMove()
				stopLeave()
				stopBlur()
			}
		})
	}
}
