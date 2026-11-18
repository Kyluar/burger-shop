/**
 * Event maps the helper accepts: element events plus the document-only ones
 * (`visibilitychange`) that never reach `HTMLElementEventMap`.
 */
type EventMaps = HTMLElementEventMap & DocumentEventMap

/**
 * Adds a listener and returns its removal. Keeps the pair in one place so a
 * cleanup can never drift from the registration (same target, type and options).
 */
export const listen = <K extends keyof EventMaps>(
	target: EventTarget,
	type: K,
	handler: (event: EventMaps[K]) => void,
	options?: AddEventListenerOptions
) => {
	target.addEventListener(type, handler as EventListener, options)

	return () =>
		target.removeEventListener(type, handler as EventListener, options)
}
