import { NgOptimizedImage } from "@angular/common"
import { Component } from "@angular/core"
import { TestBed } from "@angular/core/testing"
import { vi } from "vitest"
import { IMAGE_BREAKPOINTS, IMAGE_PROVIDERS, imageLoader } from "./image-loader"

/** Minimal host so the directive exercises the real placeholder path. */
@Component({
	imports: [NgOptimizedImage],
	template: `<img
		ngSrc="hero-burger.avif"
		width="400"
		height="400"
		placeholder
	/>`
})
class PlaceholderProbe {}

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

	it("should stay quiet for a placeholder that matches a variant", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {})

		expect(
			imageLoader({ src: "hero-burger.avif", width: 648, isPlaceholder: true })
		).toBe("hero-burger-648.avif")
		expect(warn).not.toHaveBeenCalled()

		warn.mockRestore()
	})

	it("should stay quiet for narrow requests that are not placeholders", () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {})

		expect(imageLoader({ src: "hero-burger.avif", width: 384 })).toBe(
			"hero-burger-648.avif"
		)
		expect(warn).not.toHaveBeenCalled()

		warn.mockRestore()
	})

	it("should expose the widths that have a physical file", () => {
		expect(IMAGE_BREAKPOINTS).toEqual([648, 1024, 1448, 2048])
	})
})

describe("imageLoader with NgOptimizedImage", () => {
	it("should warn and use the smallest variant for an automatic placeholder", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {})

		await TestBed.configureTestingModule({
			imports: [PlaceholderProbe],
			providers: [...IMAGE_PROVIDERS]
		}).compileComponents()

		const fixture = TestBed.createComponent(PlaceholderProbe)
		await fixture.whenStable()

		const image = (fixture.nativeElement as HTMLElement).querySelector("img")
		const guardWarnings = warn.mock.calls.filter(([message]) =>
			String(message).includes("[imageLoader]")
		)

		expect(image?.style.backgroundImage).toBe('url("hero-burger-648.avif")')
		expect(guardWarnings).toHaveLength(1)
		expect(String(guardWarnings[0][0])).toContain("30px placeholder")

		warn.mockRestore()
	})
})
