import { NgOptimizedImage } from "@angular/common"
import { Component, inject } from "@angular/core"
import { MatButtonModule } from "@angular/material/button"
import { ORDER_MESSAGE } from "../../shared/i18n/messages"
import { buildWhatsappUrl } from "../../shared/whatsapp-link"
import { APP_CONFIG } from "../../tokens"
import { ENTRANCE } from "./choreography"
import { BlurReveal } from "./directives/blur-reveal"
import { Magnetic } from "./directives/magnetic"
import { Parallax, ParallaxLayer } from "./directives/parallax"
import { RevealItems } from "./directives/reveal-items"
import { SplitTextReveal } from "./directives/split-text-reveal"
import { Wiggle } from "./directives/wiggle"

@Component({
	imports: [
		NgOptimizedImage,
		MatButtonModule,
		BlurReveal,
		Magnetic,
		Parallax,
		ParallaxLayer,
		RevealItems,
		SplitTextReveal,
		Wiggle
	],
	selector: "app-hero",
	styleUrl: "./hero.scss",
	templateUrl: "./hero.html"
})
export class Hero {
	private readonly config = inject(APP_CONFIG)

	/** Positions of the entrance stages, see `choreography.ts`. */
	protected readonly entrance = ENTRANCE

	protected readonly whatsappUrl = buildWhatsappUrl(this.config, {
		baseUrl: this.config.whatsappLinkBase,
		message: ORDER_MESSAGE
	})
	protected readonly menuUrl = this.config.menuUrl
}
