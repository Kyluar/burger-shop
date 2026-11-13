import { Component, inject } from "@angular/core"
import { MatButtonModule } from "@angular/material/button"
import { MatIconModule } from "@angular/material/icon"
import { MatToolbarModule } from "@angular/material/toolbar"
import { APP_CONFIG } from "../../tokens"

const WHATSAPP_MESSAGE = "Olá, gostaria de fazer um pedido."

@Component({
	imports: [MatToolbarModule, MatButtonModule, MatIconModule],
	selector: "app-header",
	styleUrl: "./header.scss",
	templateUrl: "./header.html"
})
export class Header {
	private readonly config = inject(APP_CONFIG)

	protected readonly whatsappUrl = this.buildWhatsappUrl(WHATSAPP_MESSAGE)

	private buildWhatsappUrl(message: string): string {
		const baseUrl = this.config.whatsappApiUrl.replace(/\/+$/, "")
		const phone =
			`${this.config.countryCode}${this.config.phoneNumber}`.replace(/\D/g, "")
		const text = encodeURIComponent(message)

		return phone ? `${baseUrl}/${phone}?text=${text}` : baseUrl
	}
}
