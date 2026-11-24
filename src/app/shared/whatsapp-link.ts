import { Environment } from "../../environments/environment.type"

export type WhatsappConfig = Pick<Environment, "countryCode" | "phoneNumber">

export type BuildWhatsappUrlOptions = {
	/** Message prefilled in the conversation. Localized by the caller. */
	message: string
	baseUrl?: string
}

/**
 * Builds a WhatsApp deep link from the store phone number and a prefilled message.
 * Returns the bare base URL when the phone number is not fully configured.
 *
 * The message is required on purpose: it is user-facing copy, so it comes from
 * the translation catalog (`shared/i18n/messages.ts`) instead of a constant
 * baked into this module.
 */
export function buildWhatsappUrl(
	config: WhatsappConfig,
	{ message, baseUrl = "https://wa.me" }: BuildWhatsappUrlOptions
): string {
	const base = baseUrl.replace(/\/+$/, "")
	const countryCode = config.countryCode.replace(/\D/g, "")
	const phoneNumber = config.phoneNumber.replace(/\D/g, "")

	if (!countryCode || !phoneNumber) {
		return base
	}

	return `${base}/${countryCode}${phoneNumber}?text=${encodeURIComponent(message)}`
}
