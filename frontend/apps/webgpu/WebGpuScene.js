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
	static groundVertices() {
		return groundVertices()
	}

	static cameraUniforms(camera, aspect) {
		const viewProjection = multiplyMatrices(perspectiveMatrix(aspect), viewMatrix(camera))
		return viewProjection
	}
}
