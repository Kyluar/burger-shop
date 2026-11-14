import { InjectionToken } from "@angular/core"
import { environment } from "../../environments/environment"
import { Environment } from "../../environments/environment.type"

export type AppConfig = Environment & {
	/** Base URL used to build WhatsApp deep links (e.g. "https://wa.me"). */
	whatsappLinkBase: string
}

export const APP_CONFIG = new InjectionToken<AppConfig>("app.config", {
	providedIn: "root",
	factory: () => ({ ...environment, whatsappLinkBase: "https://wa.me" })
})
