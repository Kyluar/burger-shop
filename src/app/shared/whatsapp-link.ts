import { Environment } from "../../environments/environment.type"

export const DEFAULT_ORDER_MESSAGE = "Olá, gostaria de fazer um pedido."

export type WhatsappConfig = Pick<Environment, "countryCode" | "phoneNumber">

export type BuildWhatsappUrlOptions = {
	message?: string
	baseUrl?: string
}

/**
 * Builds a WhatsApp deep link from the store phone number and a prefilled message.
 * Returns the bare base URL when the phone number is not fully configured.
 */
export function buildWhatsappUrl(
	config: WhatsappConfig,
	{
		message = DEFAULT_ORDER_MESSAGE,
		baseUrl = "https://wa.me"
	}: BuildWhatsappUrlOptions = {}
): string {
	const base = baseUrl.replace(/\/+$/, "")
	const countryCode = config.countryCode.replace(/\D/g, "")
	const phoneNumber = config.phoneNumber.replace(/\D/g, "")

	if (!countryCode || !phoneNumber) {
		return base
	}

	return `${base}/${countryCode}${phoneNumber}?text=${encodeURIComponent(message)}`
}
