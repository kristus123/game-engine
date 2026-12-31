const movementSpeed = 5
const mouseSensitivity = 0.002
const minimumPitch = -1.45
const maximumPitch = 1.45
const maximumIslandRadius = 11.5

export class WebGpuCamera extends SuperClass {
	constructor(canvas, lookButton, statusElement) {
		this.yaw = 0
		this.pitch = -0.38
		this.position = [0, 2.2, 5.3]
		this.movementKeys = new Set()
		this.attached = false
	}

	handleEvent(event) {
		if event.type == "click" {
			this.captureMouse()
		}
		else if event.type == "mousemove" {
			this.handleMouseMove(event)
		}
		else if event.type == "keydown" {
			this.handleKeyDown(event)
		}
		else if event.type == "keyup" {
			this.handleKeyUp(event)
		}
		else if event.type == "pointerlockchange" {
			this.handlePointerLockChange()
		}
		else if event.type == "pointerlockerror" {
			this.handlePointerLockError()
		}
		else if event.type == "blur" {
			this.handleWindowBlur()
		}
	}

	attach() {
		if this.attached {
			return
		}

		this.attached = true
		this.canvas.addEventListener("click", this)
		this.lookButton.addEventListener("click", this)
		document.addEventListener("mousemove", this)
		document.addEventListener("keydown", this)
		document.addEventListener("keyup", this)
		document.addEventListener("pointerlockchange", this)
		document.addEventListener("pointerlockerror", this)
		window.addEventListener("blur", this)
		this.statusElement.textContent = "Click the scene to capture the mouse and look around."
		this.lookButton.disabled = false
	}

	async captureMouse() {
		if !this.attached {
			return
		}

		try {
			await this.canvas.requestPointerLock()
		}
		catch {
			this.statusElement.textContent = "Could not capture the mouse."
		}
	}

	handleMouseMove(event) {
		if document.pointerLockElement != this.canvas {
			return
		}

		this.yaw += event.movementX * mouseSensitivity
		this.pitch = Math.max(minimumPitch, Math.min(maximumPitch, this.pitch - event.movementY * mouseSensitivity))
	}

	handlePointerLockChange() {
		if document.pointerLockElement == this.canvas {
			this.statusElement.textContent = "Pointer captured. WASD moves; mouse looks."
			this.lookButton.textContent = "Pointer captured"
		}
		else {
			this.movementKeys.clear()
			this.statusElement.textContent = "Click the scene or button to capture the mouse."
			this.lookButton.textContent = "Click to look around"
		}
	}

	handlePointerLockError() {
		this.statusElement.textContent = "Could not capture the mouse."
	}

	handleKeyDown(event) {
		if document.pointerLockElement != this.canvas {
			return
		}

		const key = event.key.toLowerCase()
		if key != "w" && key != "a" && key != "s" && key != "d" {
			return
		}

		this.movementKeys.add(key)
		event.preventDefault()
	}

	handleKeyUp(event) {
		this.movementKeys.delete(event.key.toLowerCase())
	}

	handleWindowBlur() {
		this.movementKeys.clear()
	}

	update(deltaMs) {
		let forward = 0
		let sideways = 0
		if this.movementKeys.has("w") {
			forward++
		}
		if this.movementKeys.has("s") {
			forward--
		}
		if this.movementKeys.has("a") {
			sideways--
		}
		if this.movementKeys.has("d") {
			sideways++
		}

		const length = Math.hypot(forward, sideways)
		if length == 0 {
			return
		}

		const distance = movementSpeed * deltaMs / 1000 / length
		const sine = Math.sin(this.yaw)
		const cosine = Math.cos(this.yaw)
		const nextX = this.position[0] + (forward * sine + sideways * cosine) * distance
		const nextZ = this.position[2] + (-forward * cosine + sideways * sine) * distance
		const nextRadius = Math.hypot(nextX, nextZ)
		if nextRadius > maximumIslandRadius {
			const scale = maximumIslandRadius / nextRadius
			this.position[0] = nextX * scale
			this.position[2] = nextZ * scale
		}
		else {
			this.position[0] = nextX
			this.position[2] = nextZ
		}
	}

	destroy() {
		if this.attached {
			this.canvas.removeEventListener("click", this)
			this.lookButton.removeEventListener("click", this)
			document.removeEventListener("mousemove", this)
			document.removeEventListener("keydown", this)
			document.removeEventListener("keyup", this)
			document.removeEventListener("pointerlockchange", this)
			document.removeEventListener("pointerlockerror", this)
			window.removeEventListener("blur", this)
			this.attached = false
		}

		this.movementKeys.clear()
		this.lookButton.disabled = true
		if document.pointerLockElement == this.canvas {
			document.exitPointerLock()
		}
	}
}
