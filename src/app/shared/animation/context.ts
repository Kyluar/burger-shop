import { afterNextRender, DestroyRef, inject } from "@angular/core"
import gsap from "gsap"
import { setupGsap } from "./gsap"

/**
 * Defers `setup` until after the next render and runs it inside a
 * `gsap.context()`. One `revert()` on destroy then undoes everything the setup
 * created: tweens, inline styles and the `matchMedia()` blocks (with their own
 * cleanups). Native listeners are not GSAP objects, so they still remove
 * themselves through `listen`.
 */
export const animateInContext = (setup: () => void) => {
	const destroyRef = inject(DestroyRef)

	afterNextRender(() => {
		setupGsap()

		const context = gsap.context(setup)

		destroyRef.onDestroy(() => context.revert())
	})
}
