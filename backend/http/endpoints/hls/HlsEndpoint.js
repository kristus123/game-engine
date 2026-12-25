Files.createFolder("public_folder/hls")

// Complete uploads are committed in order; aborted requests never write partial media.
UnsecureRoute.sendChunk = async ({ req, params, userId }) => {
	const chunks = []
	let size = 0
	for await const chunk of req {
		size += chunk.length
		if size > 16 * 1024 * 1024 {
			throw new Error("Media upload is too large")
		}
		chunks.push(chunk)
	}
	return await HlsStream.write({ ...params, userId }, Buffer.concat(chunks))
}

UnsecureRoute.startStream = async ({ body, userId }) => {
	return await HlsStream.start({ ...body, userId })
}

UnsecureRoute.stopStream = async ({ body, userId }) => {
	return await HlsStream.stop(body.revision, userId)
}

UnsecureRoute.streamOnline = async () => {
	await HlsStream.expire()
	const status = HlsStream.status()
	status.online = status.online && HlsStream.hasAvailableSegment()
	if status.state == "live" && !status.online {
		status.state = "starting"
	}
	return status
}
