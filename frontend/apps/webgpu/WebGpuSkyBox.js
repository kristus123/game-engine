const skyboxImageUrl = "/apps/webgpu/skybox/qwantani_night_puresky_8k.jpg"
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
	static async create(device, format, canvas) {
		const [vertexModule, fragmentModule, imageBlob] = await Promise.all([
			WebGpuShader(device, vertexShaderUrl),
			WebGpuShader(device, fragmentShaderUrl),
			fetchImage(skyboxImageUrl),
		])
		const imageBitmap = await createImageBitmap(imageBlob)
		let texture = null
		try {
			texture = device.createTexture({
				size: { width: imageBitmap.width, height: imageBitmap.height, depthOrArrayLayers: 1 },
				format: "rgba8unorm-srgb",
				usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
			})
			device.queue.copyExternalImageToTexture(
				{ source: imageBitmap },
				{ texture, colorSpace: "srgb", premultipliedAlpha: false },
				{ width: imageBitmap.width, height: imageBitmap.height },
			)

			device.pushErrorScope("validation")
			const pipeline = device.createRenderPipeline({
				layout: "auto",
				vertex: { module: vertexModule, entryPoint: "vertexMain" },
				fragment: { module: fragmentModule, entryPoint: "fragmentMain", targets: [{ format }] },
				primitive: { topology: "triangle-list", cullMode: "none" },
			})
			const pipelineError = await device.popErrorScope()
			if pipelineError {
				throw new Error(pipelineError.message)
			}

			const cameraBuffer = device.createBuffer({
				size: 16,
				usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
			})
			const sampler = device.createSampler({
				addressModeU: "repeat",
				addressModeV: "clamp-to-edge",
				magFilter: "linear",
				minFilter: "linear",
			})
			const bindGroup = device.createBindGroup({
				layout: pipeline.getBindGroupLayout(0),
				entries: [
					{ binding: 0, resource: texture.createView() },
					{ binding: 1, resource: sampler },
					{ binding: 2, resource: { buffer: cameraBuffer } },
				],
			})

			return new WebGpuSkyBox(canvas, device, pipeline, bindGroup, cameraBuffer, texture)
		}
		catch (error) {
			texture?.destroy()
			throw error
		}
		finally {
			imageBitmap.close()
		}
	}

	constructor(canvas, device, pipeline, bindGroup, cameraBuffer, texture) {
	}

	draw(encoder, targetView, camera) {
		this.device.queue.writeBuffer(this.cameraBuffer, 0, new Float32Array([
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
