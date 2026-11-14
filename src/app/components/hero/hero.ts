import { NgOptimizedImage } from "@angular/common"
import { Component, inject } from "@angular/core"
import { MatButtonModule } from "@angular/material/button"
import { buildWhatsappUrl } from "../../shared/whatsapp-link"
import { APP_CONFIG } from "../../tokens"

@Component({
	imports: [NgOptimizedImage, MatButtonModule],
	selector: "app-hero",
	styleUrl: "./hero.scss",
	templateUrl: "./hero.html"
})
export class Hero {
	private readonly config = inject(APP_CONFIG)

	protected readonly whatsappUrl = buildWhatsappUrl(this.config, {
		baseUrl: this.config.whatsappLinkBase
	})
	protected readonly menuUrl = this.config.menuUrl
}
