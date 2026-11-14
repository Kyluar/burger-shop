import path from "node:path"

const toProjectPath = (file) =>
	path.relative(process.cwd(), file).split(path.sep).join("/")

export default {
	"*.{js,mjs,ts,json}": "biome check --write --no-errors-on-unmatched",
	"*.html": "prettier --write",
	"*.spec.ts": (files) =>
		`pnpm exec ng test --watch=false ${files
			.map((file) => `--include "${toProjectPath(file)}"`)
			.join(" ")}`
}
