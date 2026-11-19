import {
	IMAGE_CONFIG,
	IMAGE_LOADER,
	type ImageLoader,
	type ImageLoaderConfig
} from "@angular/common"
import { isDevMode, type Provider } from "@angular/core"

/**
 * Physical files behind each width descriptor used by the responsive images.
 * The master file already holds the largest width, so it needs no extra copy.
 */
const RESPONSIVE_VARIANTS: Record<string, Record<number, string>> = {
	"hero-burger.avif": {
		648: "hero-burger-648.avif",
		1024: "hero-burger-1024.avif",
		1448: "hero-burger-1448.avif",
		2048: "hero-burger.avif"
	}
}

/** Available widths for one source, ascending, so `[0]` is the smallest file. */
const widthsOf = (variants: Record<number, string>) =>
	Object.keys(variants)
		.map(Number)
		.sort((a, b) => a - b)

/**
 * Every width that has a real file, ascending. Feeds the automatic `srcset`
 * through `IMAGE_CONFIG`, so no candidate is requested at a width that would
 * have to fall back to a file of a different size.
 */
export const IMAGE_BREAKPOINTS = [
	...new Set(
		Object.values(RESPONSIVE_VARIANTS).flatMap((variants) => widthsOf(variants))
	)
].sort((a, b) => a - b)

/**
 * Largest available width that does not exceed the request, or the smallest
 * file when the request is narrower than every variant. Overshooting would
 * download a bigger file than the slot can display.
 */
const closestWidth = (widths: number[], width: number) => {
	let resolved = widths[0]

	for (const available of widths) {
		if (available > width) break
		resolved = available
	}

	return resolved
}

/**
 * Maps a requested width to the closest file that actually contains it. Images
 * without variants (icons, non-responsive assets) are served unchanged.
 */
export const imageLoader: ImageLoader = ({
	src,
	width,
	isPlaceholder
}: ImageLoaderConfig) => {
	const variants = RESPONSIVE_VARIANTS[src]

	// Images without variants (icons, non-responsive assets) are served as-is.
	if (!variants) {
		return src
	}

	// Without a width the directive is building the plain `src` fallback.
	if (!width) {
		return src
	}

	const widths = widthsOf(variants)
	const resolved = closestWidth(widths, width)

	// A placeholder is a blurred thumbnail: resolving it to a full variant would
	// download the image a second time just to blur it. Clamp to the smallest
	// file and flag the missing thumbnail so it does not go unnoticed.
	if (isPlaceholder && width < widths[0] && isDevMode()) {
		console.warn(
			`[imageLoader] "${src}" has no ${width}px placeholder; served "${variants[resolved]}". Add a smaller variant or use a data URL placeholder.`
		)
	}

	return variants[resolved]
}

/**
 * Loader plus the breakpoints it can actually resolve. Register this once in
 * `app.config.ts` — and in component tests, which do not boot the app config —
 * so the automatic `srcset` never asks for a width that has no file.
 */
export const IMAGE_PROVIDERS: Provider[] = [
	{ provide: IMAGE_CONFIG, useValue: { breakpoints: IMAGE_BREAKPOINTS } },
	{ provide: IMAGE_LOADER, useValue: imageLoader }
]
