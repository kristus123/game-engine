function drawFrame(html, frameTime) {
	if !html.running {
		return
	}

	const deltaMs = html.lastFrameTime == null ? 0 : Math.max(0, Math.min(frameTime - html.lastFrameTime, 50))
	html.lastFrameTime = frameTime
	html.camera.update(deltaMs)
	html.renderer.render(html.camera)
	html.animationFrame = requestAnimationFrame(timestamp => drawFrame(html, timestamp))
}

export default {
	page: { persistOnClose: false },
	onFirstDomAdd: async ({ html }) => {
		html.camera = new WebGpuCamera(html.worldCanvas, html.lookButton, html.gpuStatus)
		html.running = false
		html.removed = false
		html.animationFrame = null
		html.lastFrameTime = null
		html.renderer = null
		html.handleResize = () => html.renderer?.resize()
		window.addEventListener("resize", html.handleResize)
		html.resizeObserver = new ResizeObserver(html.handleResize)
		html.resizeObserver.observe(html.worldCanvas)

		html.gpuStatus.textContent = "Loading skybox, grass texture, shaders, and car…"
		try {
			const renderer = await WebGpu.create(html.worldCanvas)
			if html.removed {
				renderer.destroy()
				return
			}

			html.renderer = renderer
			html.camera.attach()
			html.running = true
			html.animationFrame = requestAnimationFrame(timestamp => drawFrame(html, timestamp))
		}
		catch (error) {
			html.gpuStatus.textContent = "WebGPU could not start: " + (error?.message ?? "unknown error")
			html.camera.destroy()
			html.lookButton.disabled = true
			html.renderer?.destroy()
			html.renderer = null
		}
	},
	onDomRemove: ({ html }) => {
		html.removed = true
		html.running = false
		if html.animationFrame != null {
			cancelAnimationFrame(html.animationFrame)
		}
		html.resizeObserver?.disconnect()
		window.removeEventListener("resize", html.handleResize)
		html.camera.destroy()
		html.renderer?.destroy()
		html.renderer = null
	},
}
