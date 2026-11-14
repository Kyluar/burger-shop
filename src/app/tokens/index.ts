import { InjectionToken } from "@angular/core"
import { environment } from "../../environments/environment"
import { Environment } from "../../environments/environment.type"

type AppConfig = Environment & {
	/** Base URL used to build WhatsApp deep links (e.g. "https://wa.me"). */
	whatsappApiUrl: string
}

export const APP_CONFIG = new InjectionToken<AppConfig>("app.config", {
	providedIn: "root",
	factory: () => ({ ...environment, whatsappApiUrl: "https://wa.me" })
})
