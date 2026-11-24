import { buildWhatsappUrl } from "./whatsapp-link"

describe("buildWhatsappUrl", () => {
	const config = { countryCode: "55", phoneNumber: "43996025699" }
	const message = "Olá, gostaria de fazer um pedido."

	it("should build a WhatsApp link with the encoded message", () => {
		expect(
			buildWhatsappUrl(config, { message: "Olá, gostaria de fazer um pedido." })
		).toBe(
			`https://wa.me/5543996025699?text=${encodeURIComponent("Olá, gostaria de fazer um pedido.")}`
		)
	})

	it("should strip non-digit characters from the phone number", () => {
		expect(
			buildWhatsappUrl(
				{ countryCode: "+55", phoneNumber: "(43) 99602-5699" },
				{ message: "Olá" }
			)
		).toBe(`https://wa.me/5543996025699?text=${encodeURIComponent("Olá")}`)
	})

	it("should normalize trailing slashes in the base URL", () => {
		expect(
			buildWhatsappUrl(config, { message, baseUrl: "https://wa.me/" })
		).toBe(`https://wa.me/5543996025699?text=${encodeURIComponent(message)}`)
	})

	it("should fall back to the base URL when the phone is not configured", () => {
		expect(
			buildWhatsappUrl({ countryCode: "55", phoneNumber: "" }, { message })
		).toBe("https://wa.me")
		expect(
			buildWhatsappUrl(
				{ countryCode: "", phoneNumber: "43996025699" },
				{ message }
			)
		).toBe("https://wa.me")
	})
})
