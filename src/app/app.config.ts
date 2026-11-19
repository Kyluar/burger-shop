import {
	ApplicationConfig,
	provideBrowserGlobalErrorListeners
} from "@angular/core"
import { provideRouter } from "@angular/router"
import { routes } from "./app.routes"
import { IMAGE_PROVIDERS } from "./shared/image-loader"

export const appConfig: ApplicationConfig = {
	providers: [
		provideBrowserGlobalErrorListeners(),
		provideRouter(routes),
		// Image loader plus the breakpoints the automatic `srcset` may use (see
		// `shared/image-loader.ts`).
		...IMAGE_PROVIDERS
	]
}
