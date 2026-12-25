import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const SETUP_DIR = path.join(ROOT, "capacitor_setup")
const DIST_DIR = path.join(ROOT, "dist")
const APP_ID = "com.example.myapp"
const APP_NAME = "MyApp"

function run(command, args, cwd = ROOT) {
	console.log(`\n> ${command} ${args.join(" ")}`)

	const result = spawnSync(command, args, {
		cwd,
		stdio: "inherit",
		shell: process.platform == "win32",
	})

	if (result.error) {
		throw result.error
	}
	if (result.status != 0) {
		throw new Error(`Command failed: ${command} ${args.join(" ")}`)
	}
}

export function SetupCapacitor() {
	if (!fs.existsSync(DIST_DIR)) {
		throw new Error("dist folder missing. Run the frontend build first.")
	}

	fs.rmSync(SETUP_DIR, { recursive: true, force: true })
	fs.mkdirSync(SETUP_DIR, { recursive: true })
	fs.cpSync(DIST_DIR, path.join(SETUP_DIR, "dist"), { recursive: true })

	run("npm", ["init", "-y"], SETUP_DIR)
	run("npm", ["install", "@capacitor/core"], SETUP_DIR)
	run("npm", ["install", "--save-dev", "@capacitor/cli"], SETUP_DIR)
	run("npx", ["cap", "init", APP_NAME, APP_ID, "--web-dir=dist"], SETUP_DIR)
	run("npm", ["install", "@capacitor/android"], SETUP_DIR)
	run("npx", ["cap", "add", "android"], SETUP_DIR)
	run("npx", ["cap", "sync"], SETUP_DIR)
	run("npx", ["cap", "open", "android"], SETUP_DIR)
}

if (process.argv[1] && path.resolve(process.argv[1]) == fileURLToPath(import.meta.url)) {
	SetupCapacitor()
}
