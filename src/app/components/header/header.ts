import { NgOptimizedImage } from "@angular/common"
import { Component, inject } from "@angular/core"
import { MatButtonModule } from "@angular/material/button"
import { MatIconModule } from "@angular/material/icon"
import { MatToolbarModule } from "@angular/material/toolbar"
import { ORDER_MESSAGE } from "../../shared/i18n/messages"
import { buildWhatsappUrl } from "../../shared/whatsapp-link"
import { APP_CONFIG } from "../../tokens"
import { LanguageSwitcher } from "../language-switcher/language-switcher"

@Component({
	imports: [
		NgOptimizedImage,
		MatToolbarModule,
		MatButtonModule,
		MatIconModule,
		LanguageSwitcher
	],
	selector: "app-header",
	styleUrl: "./header.scss",
	templateUrl: "./header.html"
})
export class Header {
	private readonly config = inject(APP_CONFIG)

	protected readonly whatsappUrl = buildWhatsappUrl(this.config, {
		baseUrl: this.config.whatsappLinkBase,
		message: ORDER_MESSAGE
	})
	protected readonly instagramUrl = this.config.instagramUrl
}
