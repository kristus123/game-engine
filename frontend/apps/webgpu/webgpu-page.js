async function startWorld(html) {
	html.removed = false
	html.world = null
	html.gpuStatus.textContent = "Loading skybox, grass texture, shaders, and car…"

	try {
		const world = await WebGpuWorld.create(html.worldCanvas, html.lookButton, html.gpuStatus)
		if html.removed {
			world.destroy()
			return
		}
		html.world = world
	}
	catch (error) {
		html.gpuStatus.textContent = "WebGPU could not start: " + (error?.message ?? "unknown error")
		html.lookButton.disabled = true
		html.world?.destroy()
		html.world = null
	}
}

function stopWorld(html) {
	html.removed = true
	html.world?.destroy()
	html.world = null
}

export default {
	page: {
		persistOnClose: false,
		onOpen: ({ html }) => startWorld(html),
		onClose: ({ html }) => stopWorld(html),
	},
}
