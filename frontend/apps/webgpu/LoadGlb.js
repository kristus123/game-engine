const componentSizes = {
	5120: 1,
	5121: 1,
	5122: 2,
	5123: 2,
	5125: 4,
	5126: 4,
}

const componentCounts = {
	SCALAR: 1,
	VEC2: 2,
	VEC3: 3,
	VEC4: 4,
}

function readComponent(data, byteOffset, componentType) {
	if componentType == 5120 {
		return data.getInt8(byteOffset)
	}
	if componentType == 5121 {
		return data.getUint8(byteOffset)
	}
	if componentType == 5122 {
		return data.getInt16(byteOffset, true)
	}
	if componentType == 5123 {
		return data.getUint16(byteOffset, true)
	}
	if componentType == 5125 {
		return data.getUint32(byteOffset, true)
	}
	if componentType == 5126 {
		return data.getFloat32(byteOffset, true)
	}
	throw new Error(`Unsupported GLB component type: ${componentType}`)
}

function normalizeComponent(value, componentType) {
	if componentType == 5120 {
		return Math.max(value / 127, -1)
	}
	if componentType == 5121 {
		return value / 255
	}
	if componentType == 5122 {
		return Math.max(value / 32767, -1)
	}
	if componentType == 5123 {
		return value / 65535
	}
	if componentType == 5125 {
		return value / 4294967295
	}
	return value
}

function parseGlb(arrayBuffer) {
	const header = new DataView(arrayBuffer)
	if header.byteLength < 20 || header.getUint32(0, true) != 0x46546c67 {
		throw new Error("The file is not a valid GLB.")
	}
	if header.getUint32(4, true) != 2 {
		throw new Error("Only GLB version 2 is supported.")
	}
	if header.getUint32(8, true) != header.byteLength {
		throw new Error("The GLB length does not match its header.")
	}

	let document = null
	let binary = null
	for let offset = 12; offset + 8 <= header.byteLength; {
		const chunkLength = header.getUint32(offset, true)
		const chunkType = header.getUint32(offset + 4, true)
		const chunkStart = offset + 8
		const chunkEnd = chunkStart + chunkLength
		if chunkEnd > header.byteLength {
			throw new Error("The GLB contains an incomplete data chunk.")
		}

		if chunkType == 0x4e4f534a {
			const jsonBytes = new Uint8Array(arrayBuffer, chunkStart, chunkLength)
			const jsonText = new TextDecoder().decode(jsonBytes).replace(/\0/g, "").trim()
			document = JSON.parse(jsonText)
		}
		else if chunkType == 0x004e4942 {
			binary = new DataView(arrayBuffer, chunkStart, chunkLength)
		}
		offset = chunkEnd
	}

	if !document || !binary {
		throw new Error("The GLB is missing its JSON or binary data.")
	}

	return { document, binary }
}

export class LoadGlb extends SuperClass {
	static async fromUrl(url) {
		const response = await fetch(url)
		if !response.ok {
			throw new Error(`Could not fetch GLB ${url}: ${response.status}`)
		}
		return LoadGlb.fromArrayBuffer(await response.arrayBuffer())
	}

	static fromArrayBuffer(arrayBuffer) {
		const parsed = parseGlb(arrayBuffer)
		return new LoadGlb(parsed.document, parsed.binary)
	}

	constructor(document, binary) {
	}

	readAccessor(accessorIndex) {
		const accessor = this.document.accessors[accessorIndex]
		if !accessor || accessor.sparse {
			throw new Error("The GLB contains an unsupported accessor.")
		}

		const bufferView = this.document.bufferViews[accessor.bufferView]
		const componentCount = componentCounts[accessor.type]
		const componentSize = componentSizes[accessor.componentType]
		if !bufferView || !componentCount || !componentSize {
			throw new Error("The GLB contains an unsupported accessor.")
		}
		if (bufferView.buffer != 0) {
			throw new Error("The GLB uses an unsupported external buffer.")
		}

		const stride = bufferView.byteStride ?? componentCount * componentSize
		const start = (bufferView.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
		const values = new Float64Array(accessor.count * componentCount)
		for let item = 0; item < accessor.count; item++ {
			for let component = 0; component < componentCount; component++ {
				const byteOffset = start + item * stride + component * componentSize
				let value = readComponent(this.binary, byteOffset, accessor.componentType)
				if accessor.normalized {
					value = normalizeComponent(value, accessor.componentType)
				}
				values[item * componentCount + component] = value
			}
		}

		return { count: accessor.count, componentCount, values }
	}
}
