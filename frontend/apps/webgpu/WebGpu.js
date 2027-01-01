export class WebGpu {
	constructor(canvas, context, renderFormat, scene, bloom) {
		this.depthTexture = null
		this.sceneTexture = null
		this.destroyed = false
	}

	resize() {
		const bounds = this.canvas.getBoundingClientRect()
		const scale = Math.min(window.devicePixelRatio || 1, 2)
		const width = Math.max(1, Math.round(bounds.width * scale))
		const height = Math.max(1, Math.round(bounds.height * scale))
		const sizeChanged = this.canvas.width != width || this.canvas.height != height
		if sizeChanged {
			this.canvas.width = width
			this.canvas.height = height
		}
		if sizeChanged || !this.depthTexture {
			this.depthTexture?.destroy()
			this.depthTexture = WebGpuAdapter.device.createTexture({
				size: { width, height, depthOrArrayLayers: 1 },
				format: "depth24plus",
				usage: GPUTextureUsage.RENDER_ATTACHMENT,
			})
		}
		if sizeChanged || !this.sceneTexture {
			this.sceneTexture?.destroy()
			this.sceneTexture = WebGpuAdapter.device.createTexture({
				size: { width, height, depthOrArrayLayers: 1 },
				format: this.renderFormat,
				usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
			})
			this.bloom.setSource(this.sceneTexture)
		}
	}

	render(camera, animationTime) {
		const aspect = this.canvas.width / this.canvas.height
		this.scene.updateCamera(camera, aspect, animationTime)

		const encoder = WebGpuAdapter.device.createCommandEncoder()
		const sceneView = this.sceneTexture.createView()
		this.scene.draw(encoder, sceneView, this.depthTexture.createView(), camera)
		const canvasView = this.context.getCurrentTexture().createView({ format: this.renderFormat })
		this.bloom.draw(encoder, canvasView)
		WebGpuAdapter.device.queue.submit([encoder.finish()])
	}

	destroy() {
		if this.destroyed {
			return
		}
		this.destroyed = true
		this.depthTexture?.destroy()
		this.sceneTexture?.destroy()
		this.scene.destroy()
		this.bloom.destroy()
		this.context.unconfigure()
	}
}
