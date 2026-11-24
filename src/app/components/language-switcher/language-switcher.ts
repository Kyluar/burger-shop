import { Component } from "@angular/core"
import { MatButtonModule } from "@angular/material/button"
import { MatIconModule } from "@angular/material/icon"
import { MatMenuModule } from "@angular/material/menu"
import { currentLocale, LOCALES } from "../../shared/i18n/locales"

/**
 * Link to the prerendered document of each locale. A language change is a
 * navigation, not a runtime swap: each locale is a separate build (see
 * `docs/adr/0001-build-per-locale-with-angular-localize.md`).
 */
@Component({
	imports: [MatButtonModule, MatIconModule, MatMenuModule],
	selector: "app-language-switcher",
	templateUrl: "./language-switcher.html"
})
export class LanguageSwitcher {
	protected readonly current = currentLocale()
	protected readonly options = LOCALES
	protected readonly triggerLabel =
		$localize`:@@languageSwitcher.trigger:Idioma: ${this.current.label}:label:. Alterar idioma`
}
