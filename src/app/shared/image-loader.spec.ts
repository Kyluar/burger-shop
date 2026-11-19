import { imageLoader } from "./image-loader"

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

	it("should fall back to the source when the width has no variant", () => {
		expect(imageLoader({ src: "hero-burger.avif", width: 384 })).toBe(
			"hero-burger.avif"
		)
	})

	it("should keep the source untouched when no width is requested", () => {
		expect(imageLoader({ src: "hero-burger.avif" })).toBe("hero-burger.avif")
	})

	it("should keep images without variants untouched", () => {
		expect(imageLoader({ src: "favicon.svg", width: 32 })).toBe("favicon.svg")
	})
})
