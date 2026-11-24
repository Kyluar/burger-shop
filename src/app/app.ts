import { Component, inject } from "@angular/core"
import { RouterOutlet } from "@angular/router"
import { Header } from "./components/header/header"
import { Hero } from "./components/hero/hero"
import { PageMetadata } from "./shared/i18n/page-metadata"

@Component({
	imports: [Header, Hero, RouterOutlet],
	selector: "app-root",
	styleUrl: "./app.scss",
	templateUrl: "./app.html"
})
export class App {
	constructor() {
		// Runs during prerendering too, so each locale ships its own title,
		// description, canonical and `hreflang` links.
		inject(PageMetadata).apply()
	}
}
