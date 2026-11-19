import type { ImageLoader, ImageLoaderConfig } from "@angular/common"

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

/**
 * Maps a requested width to the file that actually contains it. Falls back to the
 * original source when the width is unknown, which keeps images without variants
 * working unchanged.
 */
export const imageLoader: ImageLoader = ({ src, width }: ImageLoaderConfig) => {
	const variants = RESPONSIVE_VARIANTS[src]

	if (!width || !variants) {
		return src
	}

	return variants[width] ?? src
}
