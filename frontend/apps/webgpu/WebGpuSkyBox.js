const skyboxImageUrl = "/apps/webgpu/skybox/qwantani_night_puresky_2k.jpg"
const vertexShaderUrl = "/apps/webgpu/shaders/skybox-vertex.wgsl"
const fragmentShaderUrl = "/apps/webgpu/shaders/skybox-fragment.wgsl"

async function fetchImage(url) {
	const response = await fetch(url)
	if !response.ok {
		throw new Error(`Could not fetch ${url}: ${response.status}`)
	}
	return response.blob()
}

export class WebGpuSkyBox extends SuperClass {
	static async create(format, canvas) {
		const [vertexModule, fragmentModule, imageBlob] = await Promise.all([
			WebGpuShader(vertexShaderUrl),
			WebGpuShader(fragmentShaderUrl),
			fetchImage(skyboxImageUrl),
		])
		const imageBitmap = await createImageBitmap(imageBlob)
		let texture = null
		let cameraBuffer = null
		try {
			texture = WebGpuAdapter.device.createTexture({
				size: { width: imageBitmap.width, height: imageBitmap.height, depthOrArrayLayers: 1 },
				format: "rgba8unorm-srgb",
				usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
			})
			WebGpuAdapter.device.queue.copyExternalImageToTexture(
				{ source: imageBitmap },
				{ texture, colorSpace: "srgb", premultipliedAlpha: false },
				{ width: imageBitmap.width, height: imageBitmap.height },
			)

			WebGpuAdapter.device.pushErrorScope("validation")
			const pipeline = WebGpuAdapter.device.createRenderPipeline({
				layout: "auto",
				vertex: { module: vertexModule, entryPoint: "vertexMain" },
				fragment: { module: fragmentModule, entryPoint: "fragmentMain", targets: [{ format }] },
				primitive: { topology: "triangle-list", cullMode: "none" },
			})
			const pipelineError = await WebGpuAdapter.device.popErrorScope()
			if pipelineError {
				throw new Error(pipelineError.message)
			}

			cameraBuffer = WebGpuAdapter.device.createBuffer({
				size: 16,
				usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
			})
			const sampler = WebGpuAdapter.device.createSampler({
				addressModeU: "repeat",
				addressModeV: "clamp-to-edge",
				magFilter: "linear",
				minFilter: "linear",
			})
			const bindGroup = WebGpuAdapter.device.createBindGroup({
				layout: pipeline.getBindGroupLayout(0),
				entries: [
					{ binding: 0, resource: texture.createView() },
					{ binding: 1, resource: sampler },
					{ binding: 2, resource: { buffer: cameraBuffer } },
				],
			})

			return new WebGpuSkyBox(canvas, pipeline, bindGroup, cameraBuffer, texture)
		}
		catch (error) {
			texture?.destroy()
			cameraBuffer?.destroy()
			throw error
		}
		finally {
			imageBitmap.close()
		}
	}

	constructor(canvas, pipeline, bindGroup, cameraBuffer, texture) {
	}

	draw(encoder, targetView, camera) {
		WebGpuAdapter.device.queue.writeBuffer(this.cameraBuffer, 0, new Float32Array([
			this.canvas.width,
			this.canvas.height,
			camera.yaw,
			camera.pitch,
		]))

		const renderPass = encoder.beginRenderPass({
			colorAttachments: [{
				view: targetView,
				clearValue: { r: 0.32, g: 0.65, b: 0.92, a: 1 },
				loadOp: "clear",
				storeOp: "store",
			}],
		})
		renderPass.setPipeline(this.pipeline)
		renderPass.setBindGroup(0, this.bindGroup)
		renderPass.draw(3)
		renderPass.end()
	}

	destroy() {
		this.cameraBuffer.destroy()
		this.texture.destroy()
	}
}
