import { NgOptimizedImage } from "@angular/common"
import { Component, inject } from "@angular/core"
import { MatButtonModule } from "@angular/material/button"
import { MatIconModule } from "@angular/material/icon"
import { MatToolbarModule } from "@angular/material/toolbar"
import { buildWhatsappUrl } from "../../shared/whatsapp-link"
import { APP_CONFIG } from "../../tokens"

@Component({
	imports: [NgOptimizedImage, MatToolbarModule, MatButtonModule, MatIconModule],
	selector: "app-header",
	styleUrl: "./header.scss",
	templateUrl: "./header.html"
})
export class Header {
	private readonly config = inject(APP_CONFIG)

	protected readonly whatsappUrl = buildWhatsappUrl(this.config, {
		baseUrl: this.config.whatsappLinkBase
	})
	protected readonly instagramUrl = this.config.instagramUrl
}
