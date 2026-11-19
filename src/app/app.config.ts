import { IMAGE_LOADER } from "@angular/common"
import {
	ApplicationConfig,
	provideBrowserGlobalErrorListeners
} from "@angular/core"
import { provideRouter } from "@angular/router"
import { routes } from "./app.routes"
import { imageLoader } from "./shared/image-loader"

export const appConfig: ApplicationConfig = {
	providers: [
		provideBrowserGlobalErrorListeners(),
		provideRouter(routes),
		{ provide: IMAGE_LOADER, useValue: imageLoader }
	]
}
