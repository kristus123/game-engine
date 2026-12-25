import { execFileSync } from "node:child_process"

const PORTS = [3000, 5050]

export function KillPorts() {
	if (process.platform == "win32") {
		KillWindowsPorts()
		return
	}

	for (const port of PORTS) {
		let pids
		try {
			pids = execFileSync("lsof", ["-ti", `tcp:${port}`], { encoding: "utf8" })
				.trim()
				.split(/\s+/)
				.filter(Boolean)
		}
		catch (error) {
			if (error.status == 1) {
				console.log(`No process found on port ${port}`)
				continue
			}
			console.log(error)
			console.log("failed to find processes using lsof")
			return
		}

		if (pids.length == 0) {
			console.log(`No process found on port ${port}`)
			continue
		}

		for (const pid of pids) {
			console.log(`Killing process on port ${port} (PID: ${pid})`)
			try {
				process.kill(Number(pid), "SIGKILL")
			}
			catch (error) {
				console.log(`Could not kill PID ${pid}; continuing startup`)
			}
		}
	}
}

function KillWindowsPorts() {
	try {
		const output = execFileSync("netstat", ["-ano", "-p", "tcp"], { encoding: "utf8" })
		const pids = new Map()

		for (const line of output.split(/\r?\n/)) {
			const fields = line.trim().split(/\s+/)
			if (fields[0] != "TCP" || fields[3] != "LISTENING") {
				continue
			}

			const port = Number(fields[1].split(":").at(-1))
			if (PORTS.includes(port)) {
				pids.set(fields[4], port)
			}
		}

		for (const [pid, port] of pids) {
			console.log(`Killing process on port ${port} (PID: ${pid})`)
			try {
				execFileSync("taskkill", ["/PID", pid, "/F"], { stdio: "inherit" })
			}
			catch {
				console.log(`Could not kill PID ${pid}; continuing startup`)
			}
		}

		for (const port of PORTS) {
			if (![...pids.values()].includes(port)) {
				console.log(`No process found on port ${port}`)
			}
		}
	}
	catch (error) {
		console.log(error)
		console.log("failed to kill ports on Windows")
	}
}
