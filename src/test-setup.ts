// jsdom's `matchMedia` always reports "no match", which is what
// `gsap.matchMedia()` reads to decide whether an effect runs. The mock below is
// query-aware so a spec can opt into a media state instead of every animation
// being silently disabled.
export type MediaState = {
	pointer: "fine" | "coarse"
	reducedMotion: boolean
}

// Reduced motion is the default so a spec that doesn't care about animation
// sees the same static page as before this mock existed.
const DEFAULT_MEDIA_STATE: MediaState = {
	pointer: "fine",
	reducedMotion: true
}

let state: MediaState = { ...DEFAULT_MEDIA_STATE }

export const setMediaState = (next: Partial<MediaState>) => {
	state = { ...state, ...next }
}

export const resetMediaState = () => {
	state = { ...DEFAULT_MEDIA_STATE }
}

const matchesQuery = (query: string) =>
	query.split(" and ").every((part) => {
		const clause = part.trim()

		if (clause === `(pointer: ${state.pointer})`) return true
		if (clause.startsWith("(pointer:")) return false

		if (clause.startsWith("(prefers-reduced-motion:")) {
			// The property name itself contains "reduced", so the value decides.
			const prefersReduced = !clause.includes("no-preference")
			return prefersReduced === state.reducedMotion
		}

		return false
	})

window.matchMedia = (query: string) =>
	({
		matches: matchesQuery(query),
		media: query,
		onchange: null,
		addEventListener: () => undefined,
		removeEventListener: () => undefined,
		addListener: () => undefined,
		removeListener: () => undefined,
		dispatchEvent: () => false
	}) as MediaQueryList
