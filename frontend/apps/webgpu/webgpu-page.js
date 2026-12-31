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

async function startScene(html) {
	html.running = false
	html.removed = false
	html.animationFrame = null
	html.lastFrameTime = null
	html.renderer = null
	try {
		html.camera = new WebGpuCamera(html.worldCanvas, html.lookButton, html.gpuStatus)
		html.handleResize = () => html.renderer?.resize()
		window.addEventListener("resize", html.handleResize)
		html.resizeObserver = new ResizeObserver(html.handleResize)
		html.resizeObserver.observe(html.worldCanvas)

		html.gpuStatus.textContent = "Loading skybox, grass texture, shaders, and car…"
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
		html.lookButton.disabled = true
		html.running = false
		html.removed = true
		if html.animationFrame != null {
			cancelAnimationFrame(html.animationFrame)
		}
		html.resizeObserver?.disconnect()
		if html.handleResize {
			window.removeEventListener("resize", html.handleResize)
		}
		html.camera?.destroy()
		html.camera = null
		html.renderer?.destroy()
		html.renderer = null
	}
}

function stopScene(html) {
	html.removed = true
	html.running = false
	if html.animationFrame != null {
		cancelAnimationFrame(html.animationFrame)
	}
	html.resizeObserver?.disconnect()
	if html.handleResize {
		window.removeEventListener("resize", html.handleResize)
	}
	html.camera?.destroy()
	html.camera = null
	html.renderer?.destroy()
	html.renderer = null
}

export default {
	page: {
		persistOnClose: false,
		onOpen: ({ html }) => startScene(html),
		onClose: ({ html }) => stopScene(html),
	},
}
