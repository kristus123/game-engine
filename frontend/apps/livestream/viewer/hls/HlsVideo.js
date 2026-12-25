export class HlsVideo {
	static playbackStallTimeoutMs = 10_000

	constructor(callbacks = {}) {
		this.callbacks = callbacks
		this.lastPlaybackTime = null
		this.lastPlaybackProgressAt = 0

		this.video = H.hlsVideo({
			autoplay: true,
			muted: !Permission.canPlayAudio,
			controls: false,
			playsInline: true,
			listeners: {
				playing: () => {
					this.markPlaybackStarted()
					this.callbacks.onPlaying?.()
				},
				timeupdate: () => this.notePlaybackProgress(),
			},
		})
	}

	connect(playbackId, playlistPath) {
		if this.connected && this.playbackId == playbackId && this.playlistPath == playlistPath {
			return
		}
		this.startConnection(playbackId, playlistPath)
	}

	reconnect() {
		this.startConnection(this.playbackId, this.playlistPath)
	}

	startConnection(playbackId, playlistPath) {
		this.disconnect()
		this.playbackId = playbackId
		this.playlistPath = playlistPath
		this.markPlaybackStarted()
		const sourceUrl = new URL(playlistPath, Config.httpUrl)
		sourceUrl.searchParams.set("broadcast", playbackId)
		// An old cached playlist can survive a new no-store response header.
		sourceUrl.searchParams.set("viewer", `${LocalDate.now()}-${Random.string()}`)
		const source = sourceUrl.href
		this.callbacks.onConnecting?.()
		const play = () => {
			const generation = HlsJs.generation
			return this.video.play().catch(async error => {
				if generation != HlsJs.generation {
					return
				}
				if error.name == "NotAllowedError" && !this.video.muted {
					this.video.muted = true
					this.callbacks.onAudioBlocked?.()
					await this.video.play().catch(playError => this.callbacks.onError?.(playError))
					return
				}
				if error.name != "AbortError" {
					HlsJs.handleFailure(error)
				}
			})
		}
		HlsJs.connect(this.video, source, {
			onError: error => this.callbacks.onError?.(error ?? new Error("HLS connection interrupted")),
			onManifestParsed: play,
		}).catch(error => this.callbacks.onError?.(error))
	}

	markPlaybackStarted() {
		const currentTime = this.video.currentTime
		this.lastPlaybackTime = A.finiteNumber(currentTime) ? currentTime : null
		this.lastPlaybackProgressAt = performance.now()
	}

	notePlaybackProgress() {
		const currentTime = this.video.currentTime
		if !A.finiteNumber(currentTime) {
			return
		}
		if this.lastPlaybackTime == null || currentTime > this.lastPlaybackTime + 0.05 {
			this.lastPlaybackTime = currentTime
			this.lastPlaybackProgressAt = performance.now()
		}
	}

	checkPlayback(status) {
		if !status.online || !this.connected || this.video.paused {
			return false
		}
		const currentTime = this.video.currentTime
		if !A.finiteNumber(currentTime) {
			return false
		}
		if this.lastPlaybackTime == null || currentTime > this.lastPlaybackTime + 0.05 {
			this.notePlaybackProgress()
		}
		if performance.now() - this.lastPlaybackProgressAt < HlsVideo.playbackStallTimeoutMs {
			return false
		}

		console.warn("[Viewer] Playback stalled; reconnecting", {
			playbackId: this.playbackId,
			currentTime,
		})
		this.reconnect()
		return true
	}

	get connected() {
		return HlsJs.connected
	}

	get ready() {
		return this.video.isPlaying
	}

	disconnect() {
		HlsJs.disconnect()
		this.lastPlaybackTime = null
		this.lastPlaybackProgressAt = 0
	}

}
