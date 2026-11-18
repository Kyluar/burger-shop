import { Directive, ElementRef, inject, input } from "@angular/core"
import gsap from "gsap"
import { animateInContext } from "../../../shared/animation/context"
import { POINTER_MOTION_QUERY } from "../../../shared/animation/gsap"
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
 * is elsewhere on the page. Leaving the host freezes the layers where they are
 * instead of pulling them back: the cursor is usually still on screen (over the
 * header, for instance), so a reset there reads as an unwanted jump.
 */
@Directive({ selector: "[appParallax]" })
export class Parallax {
	private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
	// Filled by the layers themselves, in template order.
	private readonly layers: ParallaxLayer[] = []

	constructor() {
		animateInContext(() => this.animate())
	}

	register(layer: ParallaxLayer) {
		this.layers.push(layer)
	}

	private animate() {
		const mm = gsap.matchMedia()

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

			// The only state worth dropping is the one nobody can see: with the
			// document hidden the ticker stops, so the frozen offset would be the
			// first thing on screen when the page comes back.
			const reset = () => {
				for (const layer of layers) {
					layer.xTo(0)
					layer.yTo(0)
				}
			}

			const hide = () => {
				if (document.hidden) reset()
			}

			const stopMove = listen(this.host.nativeElement, "pointermove", move, {
				passive: true
			})
			const stopHide = listen(document, "visibilitychange", hide)

			return () => {
				stopMove()
				stopHide()
			}
		})
	}
}
