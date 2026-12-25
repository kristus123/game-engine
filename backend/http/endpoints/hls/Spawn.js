import { spawn } from "child_process"

export class Spawn {

	constructor(command, args = [], options = {}) {
		this.p = spawn(command, args)

		this.p.stdout.on("data", data => {
			options.stdout?.(data)
		})

		this.p.stderr.on("data", data => {
			options.stderr?.(data)
		})

		this.p.stdin.on("error", error => {
			console.error(`[${command} stdin error]`, error)
		})

		this.p.on("error", error => {
			console.error(`[${command} process error]`, error)
		})

		this.p.on("close", (code, signal) => {
			if (code != 0 || signal != null) {
				console.error(`[${command}] exited unsuccessfully:`, { code, signal })
			}
		})
	}

	get stdin() {
		return this.p.stdin
	}

	get stdout() {
		return this.p.stdout
	}

	get stderr() {
		return this.p.stderr
	}

	get pid() {
		return this.p.pid
	}

	get running() {
		return this.p.exitCode == null && this.p.signalCode == null
	}

	onExit(callback) {
		this.p.once("exit", callback)
	}

	waitForSpawn() {
		return new Promise((resolve, reject) => {
			this.p.once("spawn", () => {
				resolve()
			})

			this.p.once("error", reject)
		})
	}

	waitForClose() {
		if this.p.exitCode != null || this.p.signalCode != null {
			return Promise.resolve({ code: this.p.exitCode, signal: this.p.signalCode })
		}

		return new Promise(resolve => {
			this.p.once("close", (code, signal) => {
				resolve({ code, signal })
			})
		})
	}

	write(buffer) {
		if !Buffer.isBuffer(buffer) {
			throw new Error("Spawn write expected a Buffer")
		}

		return new Promise((resolve, reject) => {
			const timeout = setTimeout(() => {
				this.p.kill("SIGKILL")
				reject(new Error("Encoder stopped accepting media"))
			}, 8_000)
			timeout.unref()
			this.stdin.write(buffer, error => {
				clearTimeout(timeout)
				if error {
					reject(error)
				}
				else {
					resolve()
				}
			})
		})
	}

	stop() {
		const closed = this.waitForClose()
		const forceKill = setTimeout(() => this.p.kill("SIGKILL"), 2_000)
		forceKill.unref()
		this.stdin.end()
		return closed.finally(() => clearTimeout(forceKill))
	}
}
