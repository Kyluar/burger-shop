import { IMAGE_BREAKPOINTS, imageLoader } from "./image-loader"

describe("imageLoader", () => {
	it("should map each hero width to its variant file", () => {
		expect(imageLoader({ src: "hero-burger.avif", width: 648 })).toBe(
			"hero-burger-648.avif"
		)
		expect(imageLoader({ src: "hero-burger.avif", width: 1024 })).toBe(
			"hero-burger-1024.avif"
		)
		expect(imageLoader({ src: "hero-burger.avif", width: 1448 })).toBe(
			"hero-burger-1448.avif"
		)
		expect(imageLoader({ src: "hero-burger.avif", width: 2048 })).toBe(
			"hero-burger.avif"
		)
	})

	it("should clamp a request below the smallest variant", () => {
		expect(imageLoader({ src: "hero-burger.avif", width: 384 })).toBe(
			"hero-burger-648.avif"
		)
	})

	it("should clamp a request between variants to the widest file that fits", () => {
		expect(imageLoader({ src: "hero-burger.avif", width: 2000 })).toBe(
			"hero-burger-1448.avif"
		)
		expect(imageLoader({ src: "hero-burger.avif", width: 3000 })).toBe(
			"hero-burger.avif"
		)
	})

	it("should keep the source untouched when no width is requested", () => {
		expect(imageLoader({ src: "hero-burger.avif" })).toBe("hero-burger.avif")
	})

	it("should keep images without variants untouched", () => {
		expect(imageLoader({ src: "favicon.svg", width: 32 })).toBe("favicon.svg")
	})

	it("should never serve the master file for a placeholder", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {})

		expect(
			imageLoader({ src: "hero-burger.avif", width: 30, isPlaceholder: true })
		).toBe("hero-burger-648.avif")
		expect(warn).toHaveBeenCalledOnce()

		warn.mockRestore()
	})

	it("should expose the widths that have a physical file", () => {
		expect(IMAGE_BREAKPOINTS).toEqual([648, 1024, 1448, 2048])
	})
})
