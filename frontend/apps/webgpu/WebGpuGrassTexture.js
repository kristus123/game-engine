const defaultGrassTextureUrl = "/apps/webgpu/ground/leafy_grass_2k.jpg"

export async function WebGpuGrassTexture(device, url = defaultGrassTextureUrl) {
	const response = await fetch(url)
	if !response.ok {
		throw new Error(`Could not fetch ${url}: ${response.status}`)
	}

	const imageBitmap = await createImageBitmap(await response.blob())
	const mipLevelCount = Math.floor(Math.log2(Math.max(imageBitmap.width, imageBitmap.height))) + 1
	let texture = null
	try {
		let uploadError = null
		device.pushErrorScope("validation")
		try {
			texture = device.createTexture({
				size: { width: imageBitmap.width, height: imageBitmap.height, depthOrArrayLayers: 1 },
				mipLevelCount,
				format: "rgba8unorm-srgb",
				usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
			})

			let width = imageBitmap.width
			let height = imageBitmap.height
			for let mipLevel = 0; mipLevel < mipLevelCount; mipLevel++ {
				const mipBitmap = mipLevel == 0
					? imageBitmap
					: await createImageBitmap(imageBitmap, {
						resizeWidth: width,
						resizeHeight: height,
						resizeQuality: "high",
					})
				try {
					device.queue.copyExternalImageToTexture(
						{ source: mipBitmap },
						{ texture, mipLevel, colorSpace: "srgb", premultipliedAlpha: false },
						{ width, height },
					)
				}
				finally {
					if mipLevel > 0 {
						mipBitmap.close()
					}
				}
				width = Math.max(1, Math.floor(width / 2))
				height = Math.max(1, Math.floor(height / 2))
			}
		}
		finally {
			uploadError = await device.popErrorScope()
		}
		if uploadError {
			throw new Error(`Could not upload grass texture: ${uploadError.message}`)
		}

		const sampler = device.createSampler({
			addressModeU: "repeat",
			addressModeV: "repeat",
			magFilter: "linear",
			minFilter: "linear",
			mipmapFilter: "linear",
		})
		return { texture, sampler }
	}
	catch (error) {
		texture?.destroy()
		throw error
	}
	finally {
		imageBitmap.close()
	}
}
