import fs from "fs"
import path from "path"

export class HlsOutput {

	static create(userId, revision, startedAt, partNumber) {
		const date = new LocalDate(new Date(startedAt))
		const year = String(date.year).padStart(4, "0")
		const month = String(date.month).padStart(2, "0")
		const day = String(date.day).padStart(2, "0")
		const playbackId = `${userId}-${revision}`
		const outputDirectory = `public_folder/hls/${year}/${month}/${day}/${playbackId}-${partNumber}`

		Files.createFolder(outputDirectory)
		return {
			outputDirectory,
			playlistPath: `/${outputDirectory}/output.m3u8`,
		}
	}

	static createArchive(userId, startedAt) {
		const date = new LocalDate(new Date(startedAt))
		const year = String(date.year).padStart(4, "0")
		const month = String(date.month).padStart(2, "0")
		const day = String(date.day).padStart(2, "0")
		const archiveDirectory = `public_folder/streams/${year}/${month}/${day}`
		const archivePath = `${archiveDirectory}/${userId}-${startedAt}.mp4`
		Files.createFolder(archiveDirectory)
		return { archiveDirectory, archivePath }
	}

	static async archive(session) {
		const segments = session.outputDirectories.flatMap(directory => {
			return fs.readdirSync(directory)
				.filter(fileName => /^segment-\d+\.ts$/.test(fileName))
				.sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]))
				.map(fileName => `${directory}/${fileName}`)
		})
		if segments.length == 0 {
			return null
		}

		const listPath = `${session.archivePath}.txt`
		const list = segments.map(segment => `file '${path.resolve(segment).replaceAll("'", "'\\''")}'`).join("\n")
		fs.writeFileSync(listPath, list)
		const process = Spawn("ffmpeg", [
			// Restore archive diagnostics by changing "quiet" to "verbose", "-nostats" to "-stats", and passing a stderr callback in Spawn's options.
			"-y",
			"-loglevel",
			"quiet",
			"-nostats",
			"-f",
			"concat",
			"-safe",
			"0",
			"-i",
			listPath,
			"-c",
			"copy",
			"-movflags",
			"+faststart",
			path.resolve(session.archivePath),
		])
		await process.waitForSpawn()
		const result = await process.waitForClose()
		fs.rmSync(listPath, { force: true })
		if result.code != 0 {
			throw new Error(`Could not create stream archive: ffmpeg exited with ${result.code}`)
		}
		for const directory of session.outputDirectories {
			fs.rmSync(directory, { recursive: true, force: true })
		}
		return `/${session.archivePath}`
	}

	static hasAvailableSegment(outputDirectory) {
		try {
			const playlistContent = fs.readFileSync(`${outputDirectory}/output.m3u8`, "utf8")
			return playlistContent.split(/\r?\n/).some(line => line && !line.startsWith("#") && fs.existsSync(`${outputDirectory}/${line}`))
		}
		catch {
			return false
		}
	}
}
