// jsdom (the Vitest environment used by the unit tests) does not implement
// matchMedia, which gsap.matchMedia() depends on. Report "no match" so the
// animations stay disabled while testing.
if (typeof window.matchMedia !== "function") {
	window.matchMedia = (query: string) =>
		({
			matches: false,
			media: query,
			onchange: null,
			addEventListener: () => undefined,
			removeEventListener: () => undefined,
			addListener: () => undefined,
			removeListener: () => undefined,
			dispatchEvent: () => false
		}) as MediaQueryList
}
