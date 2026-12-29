import assert from "node:assert/strict"
import { test } from "node:test"
import { spawn, spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { tmpdir } from "node:os"
import { mkdtempSync, rmSync } from "node:fs"
import { TranspileContent } from "../dev/transpiler/TranspileContent.js"

function load(relativePath, name, dependencies) {
	const file = new URL(`../${relativePath}`, import.meta.url)
	const source = TranspileContent(file.pathname, fs.readFileSync(file, "utf8"), [])
		.replace(/^import .*$/gm, "")
		.replace("export ", "")
	return new Function(...Object.keys(dependencies), `${source}\nreturn ${name}`)(...Object.values(dependencies))
}

const A = load("shared/assertions/A.js", "A", {
	SuperClass: class {},
	IfCondition: { validate: Boolean },
	Assert: { notNull: value => assert.ok(value != null) },
})

function run(command, args, cwd) {
	if (!A.string(cwd)) {
		cwd = process.cwd()
	}
	const child = spawn(command, args, { cwd, stdio: "ignore" })
	return {
		waitForSpawn: () => new Promise((resolve, reject) => {
			child.once("spawn", resolve)
			child.once("error", reject)
		}),
		waitForClose: () => new Promise(resolve => {
			child.once("close", (code, signal) => resolve({ code, signal }))
		}),
	}
}

test("a stopped stream's retained HLS parts become one playable MP4 archive", async () => {
	const folder = mkdtempSync(path.join(tmpdir(), "hls-archive-"))
	const previousDirectory = process.cwd()
	try {
		const check = spawnSync("ffmpeg", ["-version"], { encoding: "utf8" })
		assert.equal(check.status, 0, check.stderr)
		process.chdir(folder)
		const LocalDate = load("shared/LocalDate.js", "LocalDate", {
			SuperClass: class {},
			IfCondition: { validate: Boolean },
			Assert: { notNull: value => assert.ok(value != null) },
			A: { string: value => typeof value == "string" },
		})
		const HlsOutput = load("backend/http/endpoints/hls/HlsOutput.js", "HlsOutput", {
			SuperClass: class {},
			IfCondition: { validate: Boolean },
			Assert: { notNull: value => assert.ok(value != null) },
			LocalDate,
			Files: { createFolder: directory => fs.mkdirSync(directory, { recursive: true }) },
			Spawn: run,
			fs,
			path,
		})
		const userId = "22222222-2222-2222-2222-222222222222"
		const startedAt = Date.UTC(2026, 11, 25, 12)
		const archive = HlsOutput.createArchive(userId, startedAt)
		const parts = [0, 1].map(part => `public_folder/hls/2026/12/25/${userId}-${part}`)
		for (const [index, directory] of parts.entries()) {
			fs.mkdirSync(directory, { recursive: true })
			const generated = spawnSync("ffmpeg", [
				"-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=size=320x180:rate=30",
				"-f", "lavfi", "-i", `sine=frequency=${440 + index * 110}:sample_rate=48000`,
				"-t", "3", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
				"-c:a", "aac", "-f", "hls", "-hls_time", "2", "-hls_list_size", "60",
				"-hls_flags", "independent_segments", "-hls_segment_filename", `${directory}/segment-%d.ts`,
				`${directory}/output.m3u8`,
			], { cwd: folder, encoding: "utf8", timeout: 30_000 })
			assert.equal(generated.status, 0, generated.stderr)
		}

		const archivePath = await HlsOutput.archive({ ...archive, outputDirectories: parts })
		assert.equal(archivePath, `/${archive.archivePath}`)
		assert.equal(fs.existsSync(archive.archivePath), true)
		for (const part of parts) {
			assert.equal(fs.existsSync(part), false)
		}
		const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", archive.archivePath], {
			cwd: folder,
			encoding: "utf8",
		})
		assert.equal(probe.status, 0, probe.stderr)
		assert.deepEqual(probe.stdout.trim().split(/\r?\n/).sort(), ["audio", "video"])
	}
	finally {
		process.chdir(previousDirectory)
		rmSync(folder, { recursive: true, force: true })
	}
})
