import { ChildProcess, SocketServer } from "#root/AllImports.js"
import { KillPorts } from "./scripts/KillPorts.js"


export class Swoo {

	// todo improve later
	static KillPorts() {
		KillPorts()
	}

	static async generateDist() {
		await this.p?.kill()

		const frontendProcess = new ChildProcess(process.execPath, {
			args: ["dev/GenerateFrontend.js", "DEVELOPMENT"],
		}).start()
		this.p = frontendProcess

		const result = await frontendProcess.awaitFinish()
		if (this.p == frontendProcess) {
			this.p = null
		}
		if (result.code != 0 || result.signal != null) {
			throw new Error(`Frontend generation failed: code=${result.code}, signal=${result.signal}`)
		}
		return result
	}

	static async stop() {
		await this.p?.kill()
		this.p = null
	}

}
