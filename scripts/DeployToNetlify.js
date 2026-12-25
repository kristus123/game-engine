import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { GenerateImports } from "../dev/GenerateImports.js"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const DIST_DIR = path.join(ROOT, "dist")
const NETLIFY_SITES = [
	"30335998-1c5b-49e4-b97c-cb0f1f5b3893", // romskip
	"4ae5a7af-6cc3-4739-aa1d-56b7e52c07f9", // romskip-streamer
	"3d33ea18-8f85-455f-a357-d17b1c3221eb", // samisk-demo
	"418d33ea-fe27-488e-a20a-0d5cb2fc1251",
]

export async function DeployToNetlify() {
	process.chdir(ROOT)
	GenerateImports()

	const [{ GenerateFrontend }, { ExportAseprite }] = await Promise.all([
		import("../dev/GenerateFrontend.js"),
		import("../dev/ExportAseprite.js"),
	])

	fs.rmSync(DIST_DIR, { recursive: true, force: true })
	GenerateFrontend("PRODUCTION")
	await ExportAseprite()
	await import("../scripts/BuildExternalBundle.js")

	fs.writeFileSync(
		path.join(DIST_DIR, "_headers"),
		"/*\n  Cross-Origin-Opener-Policy: same-origin\n  Cross-Origin-Embedder-Policy: require-corp\n",
	)

	for (const site of NETLIFY_SITES) {
		console.log(`Deploying dist to Netlify site ${site}`)
		execFileSync("netlify", ["deploy", "--prod", "--no-build", "--dir=dist", `--site=${site}`], {
			cwd: ROOT,
			stdio: "inherit",
			shell: process.platform == "win32",
		})
	}
}

if (process.argv[1] && path.resolve(process.argv[1]) == fileURLToPath(import.meta.url)) {
	DeployToNetlify().catch(error => {
		console.error(error)
		process.exitCode = 1
	})
}
