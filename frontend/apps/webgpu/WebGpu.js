const defaultVertexShaderUrl = "/apps/webgpu/shaders/vertex.wgsl"
const defaultFragmentShaderUrl = "/apps/webgpu/shaders/fragment.wgsl"

export class WebGpu extends SuperClass {
	static async create(canvas, options = {}) {
		if !navigator.gpu {
			throw new Error("WebGPU is not available in this browser or context.")
		}

		const vertexUrl = options.vertexShaderUrl ?? defaultVertexShaderUrl
		const fragmentUrl = options.fragmentShaderUrl ?? defaultFragmentShaderUrl
		const [adapter, car] = await Promise.all([
			navigator.gpu.requestAdapter(),
			CarModel.load(options.modelUrl),
		])
		if !adapter {
			throw new Error("No WebGPU adapter is available on this device.")
		}

		const device = await adapter.requestDevice()
		let context = null
		let skybox = null
		let groundTexture = null
		try {
			context = canvas.getContext("webgpu")
			if !context {
				throw new Error("Could not create a WebGPU canvas context.")
			}

			const canvasFormat = navigator.gpu.getPreferredCanvasFormat()
			const renderFormat = canvasFormat.endsWith("unorm") ? `${canvasFormat}-srgb` : canvasFormat
			const viewFormats = renderFormat == canvasFormat ? [] : [renderFormat]
			context.configure({ device, format: canvasFormat, viewFormats, alphaMode: "opaque" })
			const [vertexModule, fragmentModule, loadedGroundTexture] = await Promise.all([
				WebGpuShader(device, vertexUrl),
				WebGpuShader(device, fragmentUrl),
				WebGpuGrassTexture(device),
			])
			groundTexture = loadedGroundTexture
			skybox = await WebGpuSkyBox.create(device, renderFormat, canvas)

			device.pushErrorScope("validation")
			const pipeline = device.createRenderPipeline({
				layout: "auto",
				vertex: {
					module: vertexModule,
					entryPoint: "vertexMain",
					buffers: [{
						arrayStride: 32,
						attributes: [
							{ shaderLocation: 0, offset: 0, format: "float32x3" },
							{ shaderLocation: 1, offset: 12, format: "float32x4" },
							{ shaderLocation: 2, offset: 28, format: "float32" },
						],
					}],
				},
				fragment: {
					module: fragmentModule,
					entryPoint: "fragmentMain",
					targets: [{ format: renderFormat }],
				},
				primitive: { topology: "triangle-list", cullMode: "none" },
				depthStencil: {
					format: "depth24plus",
					depthWriteEnabled: true,
					depthCompare: "less",
				},
			})
			const pipelineError = await device.popErrorScope()
			if pipelineError {
				throw new Error(pipelineError.message)
			}

			const cameraBuffer = device.createBuffer({
				size: 64,
				usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
			})
			const groundData = WebGpuScene.groundVertices()
			const groundVertexCount = groundData.length / 8
			const groundBuffer = device.createBuffer({
				size: groundData.byteLength,
				usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
			})
			const carBuffer = device.createBuffer({
				size: car.vertices.byteLength,
				usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
			})
			const indexBuffer = device.createBuffer({
				size: car.indices.byteLength,
				usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
			})
			device.queue.writeBuffer(groundBuffer, 0, groundData)
			device.queue.writeBuffer(carBuffer, 0, car.vertices)
			device.queue.writeBuffer(indexBuffer, 0, car.indices)

			const bindGroup = device.createBindGroup({
				layout: pipeline.getBindGroupLayout(0),
				entries: [
					{ binding: 0, resource: { buffer: cameraBuffer } },
					{ binding: 1, resource: groundTexture.texture.createView() },
					{ binding: 2, resource: groundTexture.sampler },
				],
			})

			const renderer = new WebGpu(canvas, device, context, renderFormat, pipeline, bindGroup, cameraBuffer, groundBuffer, groundVertexCount, carBuffer, indexBuffer, car.indexCount, skybox, groundTexture)
			renderer.resize()
			return renderer
		}
		catch (error) {
			skybox?.destroy()
			groundTexture?.texture.destroy()
			context?.unconfigure()
			device.destroy()
			throw error
		}
	}

	constructor(canvas, device, context, renderFormat, pipeline, bindGroup, cameraBuffer, groundBuffer, groundVertexCount, carBuffer, indexBuffer, carIndexCount, skybox, groundTexture) {
		this.depthTexture = null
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
			this.depthTexture = this.device.createTexture({
				size: { width, height, depthOrArrayLayers: 1 },
				format: "depth24plus",
				usage: GPUTextureUsage.RENDER_ATTACHMENT,
			})
		}
	}

	render(camera) {
		const aspect = this.canvas.width / this.canvas.height
		const cameraUniforms = WebGpuScene.cameraUniforms(camera, aspect)
		this.device.queue.writeBuffer(this.cameraBuffer, 0, cameraUniforms)

		const encoder = this.device.createCommandEncoder()
		const targetView = this.context.getCurrentTexture().createView({ format: this.renderFormat })
		this.skybox.draw(encoder, targetView, camera)
		const renderPass = encoder.beginRenderPass({
			colorAttachments: [{
				view: targetView,
				loadOp: "load",
				storeOp: "store",
			}],
			depthStencilAttachment: {
				view: this.depthTexture.createView(),
				depthClearValue: 1,
				depthLoadOp: "clear",
				depthStoreOp: "discard",
			},
		})

		renderPass.setPipeline(this.pipeline)
		renderPass.setBindGroup(0, this.bindGroup)
		renderPass.setVertexBuffer(0, this.groundBuffer)
		renderPass.draw(this.groundVertexCount)
		renderPass.setVertexBuffer(0, this.carBuffer)
		renderPass.setIndexBuffer(this.indexBuffer, "uint32")
		renderPass.drawIndexed(this.carIndexCount)
		renderPass.end()
		this.device.queue.submit([encoder.finish()])
	}

	destroy() {
		this.depthTexture?.destroy()
		this.skybox.destroy()
		this.groundTexture.texture.destroy()
		this.context.unconfigure()
		this.device.destroy()
	}
}
