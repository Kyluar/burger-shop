import {
	ApplicationConfig,
	provideBrowserGlobalErrorListeners
} from "@angular/core"
import {
	provideClientHydration,
	withI18nSupport
} from "@angular/platform-browser"
import { provideRouter } from "@angular/router"
import { routes } from "./app.routes"
import { IMAGE_PROVIDERS } from "./shared/image-loader"

export const appConfig: ApplicationConfig = {
	providers: [
		provideBrowserGlobalErrorListeners(),
		provideRouter(routes),
		// Image loader plus the breakpoints the automatic `srcset` may use (see
		// `shared/image-loader.ts`).
		...IMAGE_PROVIDERS,
		// Prerendered pages are hydrated, and `withI18nSupport()` keeps the
		// localized blocks in sync with the server-rendered markup.
		provideClientHydration(withI18nSupport())
	]
}
