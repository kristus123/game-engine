let sharedDevice = null
let sharedDevicePromise = null

export class WebGpuAdapter {
	static async initialize() {
		if (typeof navigator == "undefined" || !navigator.gpu) {
			throw new Error("WebGPU is unavailable. Enable WebGPU in a supported browser and context.")
		}

		if (sharedDevice != null) {
			return sharedDevice
		}
		if (sharedDevicePromise == null) {
			sharedDevicePromise = WebGpuAdapter.requestDevice()
		}

		try {
			sharedDevice = await sharedDevicePromise
			return sharedDevice
		}
		catch (error) {
			sharedDevicePromise = null
			throw error
		}
	}

	static get device() {
		if (sharedDevice == null) {
			throw new Error("The WebGPU device has not been initialized.")
		}
		return sharedDevice
	}

	static async requestDevice() {
		const adapter = await navigator.gpu.requestAdapter()
		if (!adapter) {
			throw new Error("No WebGPU adapter is available on this device.")
		}
		return await adapter.requestDevice()
	}
}
