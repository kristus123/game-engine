const SpriteApiForDom = SpriteApi(SuperClass)

export class ImgSprite extends SpriteApiForDom {
	constructor(source) {
		super()
		this.img = document.createElement("img")
		this.img.className = "na"
		this.objectUrl = null
		this.displayedFrame = null
		this.displayedRevision = -1
		this.pendingFrame = null
		this.isEncoding = false

		this.ready = this.initializeSpriteApiAsync(source).then(async () => {
			const frame = this.currentFrame
			const revision = this.prerenderRevision
			const objectUrl = await ImgSprite.objectUrl(this.currentFrameCanvas)
			await this.displayFrame(objectUrl, frame, revision)
			this.stopWatch.restart()
			this.updateHandle = MainLoop.add(() => this.update())
			return this
		}).catch(error => {
			throw new Error("Unable to prepare image sprite", { cause: error })
		})
	}

	get currentFrameCanvas() {
		const prerendered = this.prerenderedPictures?.[this.currentFrame]
		return prerendered?.upToDate ? prerendered.picture.canvas : null
	}

	invalidatePrerenderFrames() {
		this.markPrerenderFramesStale()
		if this.spriteApiInitializing {
			return this.ready ?? this
		}

		return this.prerenderFramesAsync()
	}

	update() {
		if !this.img.isConnected {
			this.updateHandle.stop()
			this.releaseImage()
			return
		}

		this.advanceFrame()
		const prerendered = this.prerenderedPictures[this.currentFrame]
		if !prerendered || !prerendered.upToDate {
			return
		}

		if this.displayedFrame == this.currentFrame && this.displayedRevision == this.prerenderRevision {
			return
		}

		this.pendingFrame = {
			frame: this.currentFrame,
			revision: this.prerenderRevision,
			canvas: prerendered.picture.canvas,
		}
		if !this.isEncoding {
			this.encodePendingFrame()
		}
	}

	async encodePendingFrame() {
		if this.isEncoding || !this.pendingFrame {
			return
		}

		const frame = this.pendingFrame
		this.pendingFrame = null
		if this.displayedFrame == frame.frame && this.displayedRevision == frame.revision {
			return
		}

		this.isEncoding = true
		try {
			const objectUrl = await ImgSprite.objectUrl(frame.canvas)
			if !this.img.isConnected || !this.isCurrentFrame(frame) {
				URL.revokeObjectURL(objectUrl)
				return
			}

			await this.displayFrame(objectUrl, frame.frame, frame.revision)
		}
		catch (error) {
			console.error("Unable to render image sprite frame", error)
		}
		finally {
			this.isEncoding = false
			if this.pendingFrame {
				this.encodePendingFrame()
			}
		}
	}

	async displayFrame(objectUrl, frame, revision) {
		const previousUrl = this.objectUrl
		this.img.src = objectUrl

		try {
			if typeof this.img.decode == "function" {
				await this.img.decode()
			}
		}
		catch (error) {
			URL.revokeObjectURL(objectUrl)
			if previousUrl {
				this.img.src = previousUrl
			}
			throw error
		}

		this.objectUrl = objectUrl
		this.displayedFrame = frame
		this.displayedRevision = revision
		if previousUrl {
			URL.revokeObjectURL(previousUrl)
		}
	}

	isCurrentFrame(frame) {
		const prerendered = this.prerenderedPictures[frame.frame]
		return this.currentFrame == frame.frame &&
			this.prerenderRevision == frame.revision &&
			prerendered?.upToDate
	}

	releaseImage() {
		if this.objectUrl {
			URL.revokeObjectURL(this.objectUrl)
			this.objectUrl = null
		}
	}

	static async objectUrl(canvas) {
		const blob = await new Promise((resolve, reject) => {
			canvas.toBlob(blob => {
				if !blob {
					reject(new Error("The browser could not encode an image sprite frame"))
					return
				}
				resolve(blob)
			}, "image/png")
		})
		return URL.createObjectURL(blob)
	}

	static source(sprite) {
		const canvas = sprite.currentFrameCanvas
		Assert.value(canvas, "The current image sprite frame is not ready")
		return canvas.toDataURL("image/png")
	}
}
