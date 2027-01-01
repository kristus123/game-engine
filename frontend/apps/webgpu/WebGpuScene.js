const vertexShaderUrl = "/apps/webgpu/shaders/vertex.wgsl"
const fragmentShaderUrl = "/apps/webgpu/shaders/fragment.wgsl"

function appendVertex(vertices, position, color, material) {
	vertices.push(
		position[0], position[1], position[2],
		color[0], color[1], color[2], color[3],
		material,
	)
}

function appendTriangle(vertices, a, b, c, color, material) {
	appendVertex(vertices, a, color, material)
	appendVertex(vertices, b, color, material)
	appendVertex(vertices, c, color, material)
}

function islandRing(radius, height, segmentCount, phase) {
	const ring = []
	for let segment = 0; segment < segmentCount; segment++ {
		const angle = segment * Math.PI * 2 / segmentCount
		const variation = 1
			+ Math.sin(angle * 3 + phase) * 0.035
			+ Math.cos(angle * 7 - phase) * 0.02
			+ Math.sin(angle * 11 + phase) * 0.012
		const ringRadius = radius * variation
		ring.push([Math.cos(angle) * ringRadius, height, Math.sin(angle) * ringRadius])
	}
	return ring
}

function islandRockColor(segment, lowerLayer) {
	const shade = 0.82 + (segment % 5) * 0.06
	if lowerLayer {
		return [0.12 * shade, 0.085 * shade, 0.06 * shade, 1]
	}
	return [0.22 * shade, 0.14 * shade, 0.085 * shade, 1]
}

function groundVertices() {
	const segmentCount = 40
	const surfaceHeight = -0.04
	const topRadius = 14
	const bottomRadius = 6.2
	const bottomHeight = -3.6
	const grassColor = [1, 1, 1, 1]
	const topRing = islandRing(topRadius, surfaceHeight, segmentCount, 0.4)
	const bottomRing = islandRing(bottomRadius, bottomHeight, segmentCount, 1.7)
	const center = [0, surfaceHeight, 0]
	const apex = [0, -5.2, 0]
	const vertices = []

	for let segment = 0; segment < segmentCount; segment++ {
		const nextSegment = (segment + 1) % segmentCount
		const upperRock = islandRockColor(segment, false)
		const lowerRock = islandRockColor(segment, true)

		appendTriangle(vertices, center, topRing[segment], topRing[nextSegment], grassColor, 1)
		appendTriangle(vertices, topRing[segment], bottomRing[segment], topRing[nextSegment], upperRock, 2)
		appendTriangle(vertices, topRing[nextSegment], bottomRing[segment], bottomRing[nextSegment], upperRock, 2)
		appendTriangle(vertices, bottomRing[segment], apex, bottomRing[nextSegment], lowerRock, 2)
	}

	return new Float32Array(vertices)
}

function waterSurface() {
	const segmentCount = 256
	const extent = 512
	const verticesPerRow = segmentCount + 1
	const cellSize = extent * 2 / segmentCount
	const vertices = new Float32Array(verticesPerRow * verticesPerRow * 8)
	const indices = new Uint32Array(segmentCount * segmentCount * 6)
	let indexOffset = 0

	for let row = 0; row <= segmentCount; row++ {
		for let column = 0; column <= segmentCount; column++ {
			const vertexIndex = row * verticesPerRow + column
			const vertexOffset = vertexIndex * 8
			const jitterX = Math.sin(column * 31.7 + row * 12.3) * cellSize * 0.12
			const jitterZ = Math.cos(column * 21.1 - row * 34.9) * cellSize * 0.12
			const x = -extent + column * cellSize + jitterX
			const z = -extent + row * cellSize + jitterZ

			vertices[vertexOffset] = x
			vertices[vertexOffset + 1] = 0
			vertices[vertexOffset + 2] = z
			vertices[vertexOffset + 3] = 1
			vertices[vertexOffset + 4] = 1
			vertices[vertexOffset + 5] = 1
			vertices[vertexOffset + 6] = 1
			vertices[vertexOffset + 7] = 3
		}
	}

	for let row = 0; row < segmentCount; row++ {
		for let column = 0; column < segmentCount; column++ {
			const topLeft = row * verticesPerRow + column
			const topRight = topLeft + 1
			const bottomLeft = topLeft + verticesPerRow
			const bottomRight = bottomLeft + 1

			if ((column + row) % 2 == 0) {
				indices[indexOffset] = topLeft
				indices[indexOffset + 1] = topRight
				indices[indexOffset + 2] = bottomLeft
				indices[indexOffset + 3] = topRight
				indices[indexOffset + 4] = bottomRight
				indices[indexOffset + 5] = bottomLeft
			}
			else {
				indices[indexOffset] = topLeft
				indices[indexOffset + 1] = topRight
				indices[indexOffset + 2] = bottomRight
				indices[indexOffset + 3] = bottomLeft
				indices[indexOffset + 4] = topLeft
				indices[indexOffset + 5] = bottomRight
			}
			indexOffset += 6
		}
	}

	return { vertices, indices }
}

function perspectiveMatrix(aspect) {
	const fieldOfView = Math.PI / 3
	const near = 0.1
	const far = 256
	const scale = 1 / Math.tan(fieldOfView / 2)

	return new Float32Array([
		scale / aspect, 0, 0, 0,
		0, scale, 0, 0,
		0, 0, far / (near - far), -1,
		0, 0, (near * far) / (near - far), 0,
	])
}

function viewMatrix(camera) {
	const yaw = camera.yaw
	const pitch = camera.pitch
	const position = camera.position
	const forward = [
		Math.sin(yaw) * Math.cos(pitch),
		Math.sin(pitch),
		-Math.cos(yaw) * Math.cos(pitch),
	]
	const right = [Math.cos(yaw), 0, Math.sin(yaw)]
	const up = [
		-Math.sin(yaw) * Math.sin(pitch),
		Math.cos(pitch),
		Math.cos(yaw) * Math.sin(pitch),
	]
	const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

	return new Float32Array([
		right[0], up[0], -forward[0], 0,
		right[1], up[1], -forward[1], 0,
		right[2], up[2], -forward[2], 0,
		-dot(right, position), -dot(up, position), dot(forward, position), 1,
	])
}

function multiplyMatrices(a, b) {
	const result = new Float32Array(16)
	for let column = 0; column < 4; column++ {
		for let row = 0; row < 4; row++ {
			result[column * 4 + row] =
				a[row] * b[column * 4] +
				a[4 + row] * b[column * 4 + 1] +
				a[8 + row] * b[column * 4 + 2] +
				a[12 + row] * b[column * 4 + 3]
		}
	}
	return result
}

export class WebGpuScene extends SuperClass {
	static async create(canvas, renderFormat) {
		let groundTexture = null
		let skybox = null
		let scene = null
		const buffers = []
		const createBuffer = descriptor => {
			const buffer = WebGpuAdapter.device.createBuffer(descriptor)
			buffers.push(buffer)
			return buffer
		}

		try {
			const [car, vertexModule, fragmentModule] = await Promise.all([
				CarModel.load(),
				WebGpuShader(vertexShaderUrl),
				WebGpuShader(fragmentShaderUrl),
			])
			groundTexture = await WebGpuGrassTexture()
			skybox = await WebGpuSkyBox.create(renderFormat, canvas)

			WebGpuAdapter.device.pushErrorScope("validation")
			const pipeline = WebGpuAdapter.device.createRenderPipeline({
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
			const pipelineError = await WebGpuAdapter.device.popErrorScope()
			if pipelineError {
				throw new Error(pipelineError.message)
			}

			const cameraBuffer = createBuffer({
				size: 80,
				usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
			})
			const groundData = groundVertices()
			const waterData = waterSurface()
			const groundBuffer = createBuffer({
				size: groundData.byteLength,
				usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
			})
			const waterBuffer = createBuffer({
				size: waterData.vertices.byteLength,
				usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
			})
			const waterIndexBuffer = createBuffer({
				size: waterData.indices.byteLength,
				usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
			})
			const carBuffer = createBuffer({
				size: car.vertices.byteLength,
				usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
			})
			const indexBuffer = createBuffer({
				size: car.indices.byteLength,
				usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
			})
			WebGpuAdapter.device.queue.writeBuffer(groundBuffer, 0, groundData)
			WebGpuAdapter.device.queue.writeBuffer(waterBuffer, 0, waterData.vertices)
			WebGpuAdapter.device.queue.writeBuffer(waterIndexBuffer, 0, waterData.indices)
			WebGpuAdapter.device.queue.writeBuffer(carBuffer, 0, car.vertices)
			WebGpuAdapter.device.queue.writeBuffer(indexBuffer, 0, car.indices)

			const bindGroup = WebGpuAdapter.device.createBindGroup({
				layout: pipeline.getBindGroupLayout(0),
				entries: [
					{ binding: 0, resource: { buffer: cameraBuffer } },
					{ binding: 1, resource: groundTexture.texture.createView() },
					{ binding: 2, resource: groundTexture.sampler },
				],
			})

			scene = new WebGpuScene({
				pipeline,
				bindGroup,
				cameraBuffer,
				groundBuffer,
				groundVertexCount: groundData.length / 8,
				waterBuffer,
				waterIndexBuffer,
				waterIndexCount: waterData.indices.length,
				carBuffer,
				indexBuffer,
				carIndexCount: car.indexCount,
				skybox,
				groundTexture,
			})
			buffers.length = 0
			return scene
		}
		catch (error) {
			if scene {
				scene.destroy()
			}
			else {
				skybox?.destroy()
				groundTexture?.texture.destroy()
				for const buffer of buffers {
					buffer.destroy()
				}
			}
			throw error
		}
	}

	static cameraUniforms(camera, aspect, animationTime) {
		const viewProjection = multiplyMatrices(perspectiveMatrix(aspect), viewMatrix(camera))
		const uniforms = new Float32Array(20)
		uniforms.set(viewProjection)
		uniforms[16] = animationTime
		return uniforms
	}

	constructor(resources) {
		this.destroyed = false
	}

	updateCamera(camera, aspect, animationTime) {
		const cameraUniforms = WebGpuScene.cameraUniforms(camera, aspect, animationTime)
		WebGpuAdapter.device.queue.writeBuffer(this.resources.cameraBuffer, 0, cameraUniforms)
	}

	draw(encoder, targetView, depthView, camera) {
		this.resources.skybox.draw(encoder, targetView, camera)
		const renderPass = encoder.beginRenderPass({
			colorAttachments: [{
				view: targetView,
				loadOp: "load",
				storeOp: "store",
			}],
			depthStencilAttachment: {
				view: depthView,
				depthClearValue: 1,
				depthLoadOp: "clear",
				depthStoreOp: "discard",
			},
		})

		renderPass.setPipeline(this.resources.pipeline)
		renderPass.setBindGroup(0, this.resources.bindGroup)
		renderPass.setVertexBuffer(0, this.resources.groundBuffer)
		renderPass.draw(this.resources.groundVertexCount)
		renderPass.setVertexBuffer(0, this.resources.carBuffer)
		renderPass.setIndexBuffer(this.resources.indexBuffer, "uint32")
		renderPass.drawIndexed(this.resources.carIndexCount)
		renderPass.setVertexBuffer(0, this.resources.waterBuffer)
		renderPass.setIndexBuffer(this.resources.waterIndexBuffer, "uint32")
		renderPass.drawIndexed(this.resources.waterIndexCount)
		renderPass.end()
	}

	destroy() {
		if this.destroyed {
			return
		}
		this.destroyed = true
		this.resources.skybox.destroy()
		this.resources.groundTexture.texture.destroy()
		this.resources.cameraBuffer.destroy()
		this.resources.groundBuffer.destroy()
		this.resources.waterBuffer.destroy()
		this.resources.waterIndexBuffer.destroy()
		this.resources.carBuffer.destroy()
		this.resources.indexBuffer.destroy()
	}
}
