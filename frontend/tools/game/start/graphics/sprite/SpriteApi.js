function waitForNextAnimationFrame() {
	return new Promise(resolve => requestAnimationFrame(resolve))
}

export function SpriteApi(Base) {
	return class extends Base {
		initializeSpriteApi(source) {
			this.prepareSpriteApi(source)
			for const entry of this.spriteFrameEntries {
				this.createSpriteFramePicture(entry)
			}

			this.spriteFramesReady = true
			this.prerenderFrames()
			return this
		}

		async initializeSpriteApiAsync(source) {
			this.prepareSpriteApi(source)
			this.spriteApiInitializing = true
			await waitForNextAnimationFrame()

			let chunkStarted = performance.now()
			for const entry of this.spriteFrameEntries {
				this.createSpriteFramePicture(entry)
				if performance.now() - chunkStarted >= 4 {
					await waitForNextAnimationFrame()
					chunkStarted = performance.now()
				}
			}

			this.spriteApiInitializing = false
			this.spriteFramesReady = true
			await this.prerenderFramesAsync()
			this.stopWatch.restart()
			return this
		}

		prepareSpriteApi(source) {
			this.source = source
			const { layersJson, fullJson, groupsJson } = source
			this.groupInfo = {}
			this.spriteLayerNames = []
			const groupNames = []
			for const x of groupsJson.meta.layers {
				if x.group {
					this.groupInfo[x.name] = x.group
					if !groupNames.includes(x.group) {
						groupNames.push(x.group)
					}
				}
			}

			for const x of groupsJson.meta.layers {
				if !groupNames.includes(x.name) {
					this.spriteLayerNames.push(x.name)
				}
			}
			this.spriteLayerNamesByLength = this.spriteLayerNames.slice().sort((a, b) => b.length - a.length)

			this.layers = {}
			this.layerVisibility = {}
			for const layer of this.spriteLayerNames {
				this.layerVisibility[layer] = true
			}
			this.tagFrames = {}
			this.frameDurations = {}
			this.prerenderedPictures = []
			this.spriteFrameEntries = []
			this.spriteFramesReady = false
			this.spriteApiInitializing = false
			this.prerenderRevision = 0
			this.prerenderVersion = 0
			this.prerenderRequested = true
			this.prerenderPromise = null
			this.currentFrame = 0

			this.slices = []
			if !fullJson.meta.slices.empty {
				for const x of fullJson.meta.slices {
					const slice = {
						name: x.name,
					}
					for const y of x.keys {
						const p = y.bounds
						slice.pixelPosition = Position(p.x, p.y, p.w, p.h)
					}

					this.slices.add(slice)
				}
			}

			for const [key, frameInfo] of Object.entries(layersJson.frames) {
				const { layer, frame, tag } = this.parseSpriteFrameKey(key)
				const { x, y, w, h } = frameInfo.frame
				const duration = frameInfo.duration

				this.frameDurations[frame] = duration
				this.width = w * Scale.value
				this.height = h * Scale.value
				this.layers[layer] ??= {}
				this.layerVisibility[layer] ??= true
				this.layers[layer][frame] = {
					frame,
					tag,
					duration,
					picture: null,
				}

				this.tagFrames[tag] ??= []
				if !this.tagFrames[tag].includes(frame) {
					this.tagFrames[tag].push(frame)
				}

				this.prerenderedPictures[frame] ??= {
					picture: null,
					upToDate: false,
					width: w,
					height: h,
				}
				this.spriteFrameEntries.push({ layer, frame, x, y, w, h })
			}

			this.defaultTag = this.tagFrames.idle ? "idle" : Object.keys(this.tagFrames)[0]
			this.activeTag = this.defaultTag
			this.looping = true
			this.stopWatch = StopWatch().start()
		}

		parseSpriteFrameKey(key) {
			const layer = this.spriteLayerNamesByLength.find(layerName => key.startsWith(`${layerName}_`))
			Assert.value(layer, `No sprite layer matches frame key "${key}". Available layers: ${this.spriteLayerNames.join(", ")}`)

			const frameAndTag = key.slice(layer.length + 1)
			const separator = frameAndTag.indexOf("_")
			Assert.true(separator >= 0, `Invalid sprite frame key: ${key}`)

			const frameString = frameAndTag.slice(0, separator)
			Assert.true(/^\d+$/.test(frameString), `Invalid frame number in sprite frame key: ${key}`)

			return {
				layer,
				frame: Always.integer(frameString),
				tag: frameAndTag.slice(separator + 1),
			}
		}

		createSpriteFramePicture({ layer, frame, x, y, w, h }) {
			const prerendered = this.prerenderedPictures[frame]
			prerendered.picture ??= Picture.blank(w, h)
			this.layers[layer][frame].picture = Picture.fromCrop(this.source.layersImage, x, y, w, h)
		}

		shadow(r = 0, g = 0, b = 0, a = 1.0) {
			for const picture of this.getAllPictures() {
				picture.shadow(r, g, b, a)
			}

			return this
		}

		updateShadow(position, lightPos) {
			for const picture of this.getAllPictures() {
				picture.updateShadow(position, lightPos)
			}

			return this
		}

		flicker(intensity, r = 0, g = 0, b = 0) {
			for const picture of this.getAllPictures() {
				picture.flicker(intensity, r, g, b)
			}

			return this
		}

		shake(intensity, durationSeconds) {
			for const picture of this.getAllPictures() {
				picture.shake(intensity, durationSeconds)
			}

			return this
		}

		tint(r, g, b, a) {
			for const picture of this.getAllPictures() {
				picture.tint(r, g, b, a)
			}
			this.invalidatePrerenderFrames()

			return this
		}

		mirrorX() {
			for const picture of this.getAllPictures() {
				picture.mirrorX()
			}
			this.invalidatePrerenderFrames()

			return this
		}

		mirrorY() {
			for const picture of this.getAllPictures() {
				picture.mirrorY()
			}
			this.invalidatePrerenderFrames()

			return this
		}

		changeColors(colorMap) {
			for const picture of this.getAllPictures() {
				picture.changeColors(colorMap)
			}
			this.invalidatePrerenderFrames()

			return this
		}

		setPixel(...args) {
			for const picture of this.getAllPictures() {
				picture.setPixel(...args)
			}
			this.invalidatePrerenderFrames()

			return this
		}

		reset() {
			for const picture of this.getAllPictures() {
				picture.reset()
			}
			this.invalidatePrerenderFrames()

			return this
		}

		invalidatePrerenderFrames() {
			this.markPrerenderFramesStale()
			if !this.spriteFramesReady {
				return this
			}

			this.prerenderFrames()
			return this
		}

		markPrerenderFramesStale() {
			this.prerenderRevision += 1
			this.prerenderVersion += 1
			this.prerenderRequested = true
			for const prerendered of this.prerenderedPictures {
				if prerendered {
					prerendered.upToDate = false
				}
			}
		}

		prerenderFrames() {
			for const [frame, prerendered] of this.prerenderedPictures.entries() {
				if prerendered && prerendered.picture {
					this.prerenderFrame(frame, prerendered)
				}
			}

			this.prerenderRequested = false
			return this
		}

		async prerenderFramesAsync() {
			this.prerenderRequested = true
			if this.prerenderPromise != null {
				return this.prerenderPromise
			}

			this.prerenderPromise = this.prerenderDirtyFramesAsync().finally(() => {
				this.prerenderPromise = null
			})
			return this.prerenderPromise
		}

		async prerenderDirtyFramesAsync() {
			while (this.prerenderRequested) {
				this.prerenderRequested = false
				const version = this.prerenderVersion
				let chunkStarted = performance.now()

				for const [frame, prerendered] of this.prerenderedPictures.entries() {
					if !prerendered || !prerendered.picture {
						continue
					}

					this.prerenderFrame(frame, prerendered)
					if performance.now() - chunkStarted >= 4 {
						await waitForNextAnimationFrame()
						chunkStarted = performance.now()
						if version != this.prerenderVersion {
							this.prerenderRequested = true
							break
						}
					}
				}

				if version != this.prerenderVersion {
					this.prerenderRequested = true
				}
			}

			return this
		}

		prerenderFrame(frame, prerendered) {
			prerendered.picture.clear()

			for const drawLayer of ["D3", "D2", "D1"] {
				for const [layer, frames] of Object.entries(this.layers) {
					const frameInfo = frames[frame]
					if frameInfo && frameInfo.picture && this.isLayerVisible(layer) && this.group(layer) == drawLayer {
						prerendered.picture.applyCanvas(frameInfo.picture.canvas)
					}
				}
			}

			prerendered.upToDate = true
		}

		play(tag) {
			return this.setActiveTag(tag, false)
		}

		loop(tag) {
			return this.setActiveTag(tag, true)
		}

		playTag(tag) {
			return this.play(tag)
		}

		loopTag(tag) {
			return this.loop(tag)
		}

		setActiveTag(tag, looping) {
			const frames = this.tagFrames[tag]
			Assert.value(frames, `Sprite animation tag not found: ${tag}. Available tags: ${Object.keys(this.tagFrames).join(", ")}`)

			this.activeTag = tag
			this.looping = looping

			this.stopWatch.restart()
			this.currentFrame = frames.first

			return this
		}

		*getAllStuff(wantedFrame) {
			for const [layer, frames] of this.layers.all {
				if !this.isLayerVisible(layer) {
					continue
				}
				const { frame, tag, duration, picture } = frames[wantedFrame]

				yield { layer, frames, frame, tag, duration, picture }
			}
		}

		*getAllPictures() {
			for const frames of Object.values(this.layers) {
				for const { picture } of Object.values(frames) {
					if picture {
						yield picture
					}
				}
			}
		}

		group(layer) { // we use groups in aseprite
			return this.groupInfo[layer] ?? "D1"
		}

		showLayer(name) {
			return this.setLayerVisibility(name, true)
		}

		hideLayer(name) {
			return this.setLayerVisibility(name, false)
		}

		setLayerVisibility(name, visible) {
			Assert.true(typeof name == "string", "Sprite layer name must be a string")
			const layer = this.spriteLayerNames.find(layerName => layerName.toLowerCase() == name.toLowerCase())
			Assert.value(layer, `Sprite layer not found: ${name}. Available layers: ${this.spriteLayerNames.join(", ")}`)
			if this.layerVisibility[layer] == visible {
				return this
			}

			this.layerVisibility[layer] = visible
			return this.invalidatePrerenderFrames()
		}

		isLayerVisible(layer) {
			return this.layerVisibility[layer] != false
		}

		*picturesInGroup(group) {
			for const { layer, picture } of this.getAllStuff(this.currentFrame) {
				if this.group(layer) == group {
					yield picture
				}
			}
		}

		get currentFrameCanvas() {
			const prerendered = this.prerenderedPictures[this.currentFrame]
			if !prerendered.upToDate {
				this.prerenderFrames()
			}
			return prerendered.picture.canvas
		}

		advanceFrame() {
			if this.stopWatch.time < this.frameDurations[this.currentFrame] {
				return
			}

			this.stopWatch.restart()
			if this.tagFrames[this.activeTag].includes(this.currentFrame + 1) {
				this.currentFrame += 1
			}
			else if this.looping {
				this.loop(this.activeTag)
			}
			else {
				this.loop(this.defaultTag)
			}

			this.onNewFrame?.(this.currentFrame)
		}
	}
}
