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
}
