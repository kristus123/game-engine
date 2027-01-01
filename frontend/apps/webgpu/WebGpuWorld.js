export class WebGpuWorld {
	static async create(canvas, lookButton, statusElement) {
		await WebGpuAdapter.initialize()
		let context = null
		let scene = null
		let bloom = null
		let renderer = null
		let world = null

		try {
			context = canvas.getContext("webgpu")
			if !context {
				throw new Error("Could not create a WebGPU canvas context.")
			}

			const canvasFormat = navigator.gpu.getPreferredCanvasFormat()
			const renderFormat = canvasFormat.endsWith("unorm") ? `${canvasFormat}-srgb` : canvasFormat
			const viewFormats = renderFormat == canvasFormat ? [] : [renderFormat]
			context.configure({ device: WebGpuAdapter.device, format: canvasFormat, viewFormats, alphaMode: "opaque" })

			scene = await WebGpuScene.create(canvas, renderFormat)
			bloom = await WebGpuBloom.create(renderFormat)
			renderer = new WebGpu(canvas, context, renderFormat, scene, bloom)
			scene = null
			bloom = null
			world = new WebGpuWorld(canvas, lookButton, statusElement, renderer)
			world.start()
			return world
		}
		catch (error) {
			if world {
				world.destroy()
			}
			else if renderer {
				renderer.destroy()
			}
			else {
				scene?.destroy()
				bloom?.destroy()
				context?.unconfigure()
			}
			throw error
		}
	}

	constructor(canvas, lookButton, statusElement, renderer) {
		this.camera = new WebGpuCamera(canvas, lookButton, statusElement)
		this.running = false
		this.animationFrame = null
		this.lastFrameTime = null
		this.animationTime = 0
		this.destroyed = false
		this.handleResize = () => this.renderer.resize()
		this.handleFrame = frameTime => this.drawFrame(frameTime)
		this.resizeObserver = new ResizeObserver(this.handleResize)
		this.resizeObserver.observe(canvas)
	}

	start() {
		window.addEventListener("resize", this.handleResize)
		this.handleResize()
		this.camera.attach()
		this.running = true
		this.animationFrame = requestAnimationFrame(this.handleFrame)
	}

	drawFrame(frameTime) {
		if !this.running {
			return
		}

		const deltaMs = this.lastFrameTime == null ? 0 : Math.max(0, Math.min(frameTime - this.lastFrameTime, 50))
		this.lastFrameTime = frameTime
		this.camera.update(deltaMs)
		this.animationTime += deltaMs / 1000
		this.renderer.render(this.camera, this.animationTime)
		this.animationFrame = requestAnimationFrame(this.handleFrame)
	}

	destroy() {
		if this.destroyed {
			return
		}
		this.destroyed = true
		this.running = false
		if this.animationFrame != null {
			cancelAnimationFrame(this.animationFrame)
		}
		window.removeEventListener("resize", this.handleResize)
		this.resizeObserver.disconnect()
		this.camera.destroy()
		this.renderer.destroy()
	}
}
