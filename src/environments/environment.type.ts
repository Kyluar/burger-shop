export type Environment = {
	nodeEnv: "production" | "development"
	/** Country code in E.164 format without the leading "+" (e.g. "55" for Brazil). */
	countryCode: string
	/** National phone number, digits only, including the area code (e.g. "43996025699"). */
	phoneNumber: string
	/** Public Instagram profile URL. */
	instagramUrl: string
	/** Digital menu URL. */
	menuUrl: string
	/**
	 * Public origin of the site, without a trailing slash (e.g.
	 * "https://burgershop.example"). Used to build the canonical URL, the
	 * `hreflang` links and `og:url`, which search engines and social crawlers
	 * only accept as absolute URLs. When it is not set, those tags are emitted
	 * with relative paths (canonical only) or skipped.
	 */
	siteUrl?: string
}
