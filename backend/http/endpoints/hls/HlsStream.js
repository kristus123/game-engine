export class HlsStream {

	static session = null
	static pending = Promise.resolve()

	static queue(callback) {
		const result = this.pending.then(callback)
		this.pending = result.catch(error => console.warn("Stream operation failed", error))
		return result
	}

	static deadline() {
		return this.session.lastMediaAt + Config.streamStallMs + Config.streamReconnectMs
	}

	static expire() {
		return this.queue(async () => {
			if this.session && Date.now() >= this.deadline() {
				await this.stopNow(this.session.revision, this.session.userId)
			}
		})
	}

	static status() {
		const session = this.session
		if !session {
			return { online: false, state: "offline", playbackId: null, playlistPath: null, remainingMs: 0 }
		}

		const reconnecting = Date.now() >= session.lastMediaAt + Config.streamStallMs
		const online = !reconnecting && Ffmpeg.running && session.hasMedia
		return {
			online,
			state: reconnecting ? "reconnecting" : online ? "live" : "starting",
			playbackId: `${session.userId}-${session.revision}`,
			playlistPath: session.playlistPath,
			remainingMs: Math.max(0, this.deadline() - Date.now()),
		}
	}

	static hasAvailableSegment() {
		const session = this.session
		if !session {
			return false
		}

		return HlsOutput.hasAvailableSegment(session.outputDirectory)
	}

	static start(options) {
		return this.queue(() => this.startNow(options))
	}

	static async startNow({ userId, revision, mimeType, resume = false }) {
		if this.session && Date.now() >= this.deadline() {
			await this.stopNow(this.session.revision, this.session.userId)
		}
		if typeof userId != "string" || !/^[a-f0-9-]{36}$/.test(userId) || !Number.isSafeInteger(revision) || revision < 0 || mimeType != "webm" {
			throw new Error("Invalid broadcast identifiers or unsupported recording format")
		}
		if resume && this.session?.userId != userId {
			return { accepted: false, expired: true }
		}
		if this.session && this.session.userId != userId {
			return { accepted: false, expired: false }
		}
		if this.session?.revision == revision && Ffmpeg.running {
			return { accepted: true }
		}

		if !this.session {
			const startedAt = Date.now()
			this.session = {
				userId,
				startedAt,
				lastMediaAt: startedAt,
				hasMedia: false,
				outputDirectories: [],
				...HlsOutput.createArchive(userId, startedAt),
			}
		}
		Object.assign(this.session, { revision, sequence: -1, hasMedia: false })

		if Ffmpeg.active {
			await Ffmpeg.stop()
		}

		const paths = HlsOutput.create(userId, revision, Date.now(), this.session.outputDirectories.length)
		this.session.outputDirectories.push(paths.outputDirectory)
		Object.assign(this.session, paths)

		await Ffmpeg.start(mimeType, paths.outputDirectory, () => {
			if this.session?.revision == revision {
				this.session.lastMediaAt = Math.min(this.session.lastMediaAt, Date.now() - Config.streamStallMs)
			}
		})

		return { accepted: true }
	}

	static write(params, buffer) {
		return this.queue(() => this.writeNow(params, buffer))
	}

	static async writeNow({ userId, revision, sequence }, buffer) {
		if this.session && Date.now() >= this.deadline() {
			await this.stopNow(this.session.revision, this.session.userId)
		}
		const session = this.session
		if !session || session.userId != userId {
			return { accepted: false, expired: true }
		}
		sequence = Number(sequence)
		revision = Number(revision)
		if session.revision != revision || !Number.isSafeInteger(sequence) || sequence < 0 || !Ffmpeg.running {
			return { accepted: false, expired: false }
		}
		// A retried request must never feed the same media bytes to the encoder twice.
		if sequence <= session.sequence {
			return { accepted: true }
		}
		if sequence != session.sequence + 1 || buffer.length == 0 {
			return { accepted: false, expired: false }
		}

		await Ffmpeg.write(buffer)

		session.sequence = sequence
		session.hasMedia = true
		session.lastMediaAt = Date.now()

		return { accepted: true }
	}

	static stop(revision, userId) {
		return this.queue(() => this.stopNow(revision, userId))
	}

	static async stopNow(revision, userId) {
		if this.session?.revision != Number(revision) || this.session?.userId != userId {
			return { accepted: false, expired: true }
		}
		if Ffmpeg.active {
			await Ffmpeg.stop()
		}
		const archivePath = await HlsOutput.archive(this.session)
		this.session = null
		return { accepted: true, archivePath }
	}
}

const streamExpiryTimer = setInterval(() => {
	HlsStream.expire().catch(error => console.warn("Stream expiry failed", error))
}, 1_000)
streamExpiryTimer.unref()
