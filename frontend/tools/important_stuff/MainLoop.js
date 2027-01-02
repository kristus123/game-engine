export class MainLoop {
	static callbacks = new Set()
	static frame = null

	static add(run) {
		const callback = { run, playing: true }
		this.callbacks.add(callback)
		this.schedule()

		return {
			pause: () => {
				callback.playing = false
				this.stopIfIdle()
			},
			resume: () => {
				callback.playing = true
				this.schedule()
			},
			stop: () => {
				this.callbacks.delete(callback)
				this.stopIfIdle()
			},
		}
	}

	static start(run) {
		return this.add(() => {
			DeltaTime.update()
			run()
		})
	}

	static schedule() {
		if this.frame != null || !Array.from(this.callbacks).some(callback => callback.playing) {
			return
		}

		this.frame = requestAnimationFrame(() => {
			this.frame = null
			try {
				for const callback of this.callbacks {
					if callback.playing {
						callback.run()
					}
				}
			}
			finally {
				this.schedule()
			}
		})
	}

	static stopIfIdle() {
		if Array.from(this.callbacks).some(callback => callback.playing) {
			return
		}

		if this.frame != null {
			cancelAnimationFrame(this.frame)
			this.frame = null
		}
	}
}
