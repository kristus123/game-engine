export class AudioTrack {

	constructor() {
		this.inputGain = SoundContext.createGain()
		this.output = this.inputGain // codex - is this one redundant? isn't it just the same as this.inputGain ?
		this.sources = new Set()
		this.analyser = Vst.analyser(512)
		this.levelBuffer = new Float32Array(this.analyser.fftSize)
		this.inputGain.connect(this.analyser)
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

	get gain() {
		return this.inputGain.gain.value
	}

	set gain(val) {
		// I think this should have a minimum and maximum value but I'm not sure what those should be
		this.inputGain.gain.value = val
	}

	routeTo(target) {
		this.output.connect(target.input ?? target.inputGain ?? target)
		return target
	}

	apply(effect) {
		this.output.connect(effect.input ?? effect)
		this.output = effect.output ?? effect
		return this
	}

	play(sound) {
		if Array.isArray(sound) {
			throw new Error("AudioTrack.play() cannot play an array. Choose one cue from the array and pass that cue instead.")
		}

		const buffer = sound?.buffer ?? sound
		if !(buffer instanceof AudioBuffer) {
			throw new Error("AudioTrack.play() expects an AudioBuffer or a cue containing an AudioBuffer in its buffer property.")
		}

		if SoundContext.suspended {
			SoundContext.context.resume()
		}

		const source = SoundContext.context.createBufferSource()
		source.buffer = buffer
		source.connect(this.inputGain)
		let resolvePlayback
		const playbackFinished = new Promise(resolve => resolvePlayback = resolve)
		source.onended = () => {
			this.sources.delete(source)
			resolvePlayback()
		}
		this.sources.add(source)

		const startTime = sound?.startTime ?? 0
		try {
			if sound?.duration == null {
				source.start(0, startTime)
			}
			else {
				source.start(0, startTime, sound.duration)
			}
		}
		catch (error) {
			this.sources.delete(source)
			source.disconnect()
			throw error
		}

		return playbackFinished
	}

	stop() { // is this ever used ? and when should it be used?
		for const source of this.sources {
			try {
				source.stop()
			}
			catch (_) {
				// The source may already have ended.
			}
		}
		this.sources.clear()

		return this
	}
}
