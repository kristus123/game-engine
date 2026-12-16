import { ImproveSwitchCase } from "./ImproveSwitchCase.js"
import { ImproveIf } from "./ImproveIf.js"
import { ImproveFor } from "./ImproveFor.js"

export function TranspileControlFlow(filePath, fileContent) {
	if (fileContent.includes("// disable-transpiling")) {
		return fileContent
	}
	const lines = fileContent.replaceAll("\r\n", "\n").split("\n")
	for (let i = 0; i < lines.length; i++) {
		ImproveSwitchCase(lines, i)
		if (filePath.split(/[\\/]/).pop() != "IfCondition.js") {
			ImproveIf(lines, i)
		}
		if (/^\s*for(?:\s+await)?\s+(?!\()/.test(lines[i])) {
			ImproveFor(lines, i)
		}
	}
	return lines.join("\n")
}
