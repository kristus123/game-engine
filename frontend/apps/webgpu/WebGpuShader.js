export async function WebGpuShader(url) {
	const response = await fetch(url)
	if !response.ok {
		throw new Error(`Could not fetch ${url}: ${response.status}`)
	}

	const code = await response.text()
	const module = WebGpuAdapter.device.createShaderModule({ code })
	const compilation = await module.getCompilationInfo()
	const error = compilation.messages.find(message => message.type == "error")
	if error {
		throw new Error(`${url}: ${error.message}`)
	}
	return module
}
