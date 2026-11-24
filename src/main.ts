/// <reference types="@angular/localize" />

import { bootstrapApplication } from "@angular/platform-browser"
import { App } from "./app/app"
import { appConfig } from "./app/app.config"

import "@fontsource-variable/inter/wght.css"
import "@fontsource/pirata-one"

bootstrapApplication(App, appConfig).catch((err) => console.error(err))
