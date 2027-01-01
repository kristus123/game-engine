const vertexShaderUrl = "/apps/webgpu/shaders/bloom-vertex.wgsl"
const fragmentShaderUrl = "/apps/webgpu/shaders/bloom-fragment.wgsl"

export class WebGpuBloom extends SuperClass {
	static async create(renderFormat) {
		const [vertexModule, fragmentModule] = await Promise.all([
			WebGpuShader(vertexShaderUrl),
			WebGpuShader(fragmentShaderUrl),
		])

		WebGpuAdapter.device.pushErrorScope("validation")
		const pipeline = WebGpuAdapter.device.createRenderPipeline({
			layout: "auto",
			vertex: { module: vertexModule, entryPoint: "vertexMain" },
			fragment: { module: fragmentModule, entryPoint: "fragmentMain", targets: [{ format: renderFormat }] },
			primitive: { topology: "triangle-list" },
		})
		const pipelineError = await WebGpuAdapter.device.popErrorScope()
		if pipelineError {
			throw new Error(pipelineError.message)
		}

		const sampler = WebGpuAdapter.device.createSampler({
			addressModeU: "clamp-to-edge",
			addressModeV: "clamp-to-edge",
			magFilter: "linear",
			minFilter: "linear",
		})
		return new WebGpuBloom(pipeline, sampler)
	}

	constructor(pipeline, sampler) {
	}

	setSource(texture) {
		this.bindGroup = WebGpuAdapter.device.createBindGroup({
			layout: this.pipeline.getBindGroupLayout(0),
			entries: [
				{ binding: 0, resource: texture.createView() },
				{ binding: 1, resource: this.sampler },
			],
		})
	}

	draw(encoder, targetView) {
		const renderPass = encoder.beginRenderPass({
			colorAttachments: [{
				view: targetView,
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
		this.bindGroup = null
	}
}
