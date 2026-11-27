import gsap from "gsap"
import { CustomEase } from "gsap/CustomEase"
import { CustomWiggle } from "gsap/CustomWiggle"
import { SplitText } from "gsap/SplitText"

let registered = false

/**
 * Name of the ease registered by `setupGsap()`. Using the name instead of the
 * `wiggle({...})` string makes the tween vars readable and skips the parser on
 * every tween creation.
 */
export const WIGGLE_EASE = "heroWiggle"

/**
 * Registers the plugins the animations depend on. Called from the first setup
 * instead of running as an import side effect: nothing is registered on pages
 * that don't animate, and `registerPlugin` is idempotent, so the guard only
 * avoids the repeated call.
 */
export const setupGsap = () => {
	if (registered) return

	registered = true
	gsap.registerPlugin(SplitText, CustomEase, CustomWiggle)

	CustomWiggle.create(WIGGLE_EASE, { wiggles: 8, type: "easeOut" })
}

// Media queries shared by the animated effects.
export const MOTION_QUERY = "(prefers-reduced-motion: no-preference)"
export const POINTER_MOTION_QUERY = `(pointer: fine) and ${MOTION_QUERY}`

// Entrance presets shared by every text reveal. Importers still get the type
// check from `TweenVars`.
export const WORDS_FROM = {
	y: -100,
	opacity: 0,
	rotation: "random(-80, 80)",
	duration: 1,
	ease: "back",
	stagger: 0.15
} satisfies gsap.TweenVars

export const LINES_FROM = {
	rotationX: -100,
	transformOrigin: "50% 50% -160px",
	opacity: 0,
	duration: 1,
	ease: "power3",
	stagger: 0.25
} satisfies gsap.TweenVars

// The blurred, scaled state this resolves lives in the stylesheet, so the
// element is painted from the first frame; that is also why the values are
// breakpoint-agnostic.
export const FOCUS_IN = {
	filter: "blur(0px)",
	scale: 1,
	duration: 0.7,
	ease: "power2.out"
} satisfies gsap.TweenVars
