export class AudioTrack {

	constructor() {
		this.inputGain = SoundContext.createGain()
		this.output = this.inputGain
		this.sources = new Set()

		this.analyser = Vst.analyser(512)

		this.levelBuffer = new Float32Array(this.analyser.fftSize)
		this.inputGain.connect(this.analyser)

		this.playbackQueue = PromiseQueue()
	}

	get db() {
		this.analyser.getFloatTimeDomainData(this.levelBuffer)
		let sum = 0
		for const sample of this.levelBuffer {
			sum += sample * sample
		}
		const rms = Math.sqrt(sum / this.levelBuffer.length)
		return rms == 0 ? -Infinity : 20 * Math.log10(rms)
	}

	get input() {
		return this.inputGain
	}

	get gain() {
		return this.inputGain.gain.value
	}

	set gain(val) {
		Assert.numberBetween(val, 0.0, 1.0)
		this.inputGain.gain.value = val
	}

	routeTo(destination) {
		this.output.connect(Assert.audioNode(destination))
		return destination
	}

	apply(effect) {
		this.output.connect(effect.input ?? effect)
		this.output = effect.output ?? effect
		return this
	}

	play(sound) {
		return this.startPlayback(this.getPlayback(sound))
	}

	async playIfNothingIsQueued(sound) {
		const playback = this.getPlayback(sound)
		return this.playbackQueue.addIfNothingIsQueued(() => this.startPlayback(playback))
	}

	putInPlayQueue(sound) {
		const playback = this.getPlayback(sound)
		return this.playbackQueue.add(() => this.startPlayback(playback))
	}

	clearQueue() {
		this.playbackQueue.clear()
		return this
	}

	forcePlay(sound) {
		const playback = this.getPlayback(sound)
		this.stop()

		return this.playbackQueue.addFirst(() => this.startPlayback(playback))
	}

	stop() {
		for const source of this.sources {
			try {
				source.stop()
			}
			catch (_) {
				// The source has already ended.
			}
		}

		return this
	}

	forceStop() {
		this.clearQueue()
		this.stop()
		return this
	}

	getPlayback(sound) {
		Assert.notList(sound, "AudioTrack.play() cannot play an array. Choose one cue from the array and pass that cue instead.")

		return {
			buffer: Assert.audioBuffer(sound?.buffer ?? sound),
			startTime: sound?.startTime ?? 0,
			duration: sound?.duration,
		}
	}

	async startPlayback(playback) {
		const { buffer, startTime, duration } = playback
		await SoundContext.resumeIfSuspended()

		const source = SoundContext.createBufferSource(buffer, this.inputGain)
		this.sources.add(source)
		const playbackFinished = new Promise(resolvePlayback => {
			source.onended = resolvePlayback

			if duration == null {
				source.start(0, startTime)
			}
			else {
				source.start(0, startTime, duration)
			}
		})

		await playbackFinished.finally(() => {
			this.sources.delete(source)
			source.disconnect()
		})
	}
}
