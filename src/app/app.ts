import { Component, signal } from "@angular/core"
import { RouterOutlet } from "@angular/router"
import { Header } from "./components/header/header"
import { Hero } from "./components/hero/hero"

@Component({
	imports: [Header, Hero, RouterOutlet],
	selector: "app-root",
	styleUrl: "./app.scss",
	templateUrl: "./app.html"
})
export class App {
	protected readonly title = signal("burger-shop")
}
