const defaultCarUrl = "/apps/webgpu/models/car-racing-car.glb"

function readCarGeometry(glb) {
	const document = glb.document
	const scene = document.scenes[document.scene ?? 0]
	if !scene || !scene.nodes || scene.nodes.length == 0 {
		throw new Error("The car GLB has no scene nodes.")
	}

	const node = document.nodes[scene.nodes[0]]
	if !node || node.mesh == null {
		throw new Error("The car GLB has no mesh to render.")
	}
	const mesh = document.meshes[node.mesh]
	if !mesh || !mesh.primitives || mesh.primitives.length == 0 {
		throw new Error("The car GLB has no mesh primitives.")
	}

	const primitive = mesh.primitives[0]
	if primitive.mode != null && primitive.mode != 4 {
		throw new Error("The car mesh must use triangle geometry.")
	}

	const attributes = primitive.attributes
	const positions = glb.readAccessor(attributes.POSITION)
	const colors = attributes.COLOR_0 == null ? null : glb.readAccessor(attributes.COLOR_0)
	const vertices = new Float32Array(positions.count * 8)
	for let index = 0; index < positions.count; index++ {
		const positionOffset = index * positions.componentCount
		const colorOffset = colors == null ? 0 : index * colors.componentCount
		const outputOffset = index * 8
		vertices[outputOffset] = positions.values[positionOffset]
		vertices[outputOffset + 1] = positions.values[positionOffset + 1]
		vertices[outputOffset + 2] = positions.values[positionOffset + 2]
		vertices[outputOffset + 3] = colors == null ? 0.82 : colors.values[colorOffset]
		vertices[outputOffset + 4] = colors == null ? 0.12 : colors.values[colorOffset + 1]
		vertices[outputOffset + 5] = colors == null ? 0.08 : colors.values[colorOffset + 2]
		vertices[outputOffset + 6] = colors == null || colors.componentCount == 3 ? 1 : colors.values[colorOffset + 3]
		vertices[outputOffset + 7] = 0
	}

	const indexData = primitive.indices == null ? null : glb.readAccessor(primitive.indices)
	const indices = indexData == null
		? Uint32Array.from({ length: positions.count }, (_, index) => index)
		: new Uint32Array(indexData.values)

	return { vertices, indices, indexCount: indices.length }
}

export class CarModel extends SuperClass {
	static async load(url = defaultCarUrl) {
		const glb = await LoadGlb.fromUrl(url)
		return readCarGeometry(glb)
	}
}
