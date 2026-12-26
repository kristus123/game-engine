import { Regex } from "../Regex.js"
import { ConvertControlFlowSyntax } from "../ConvertControlFlowSyntax.js"

function tabCount(str) {
	return (str.match(/\t/g) || []).length
}

export function ImproveSwitchCase(lines, i) {
	if (ConvertControlFlowSyntax.line(lines[i]) != lines[i]) {
		return
	}

	if (Regex.simple(lines[i], "switch * {")) {

		const s = Regex.editIfMatch(lines[i], "switch * {", "switch (*) {")

		lines[i] = "\t".repeat(tabCount(lines[i])) + s

		let defaultBlockPresent = false
		let endLineNumber = false
		for (let ii = 1 ; true ; ii++) {
			if (lines[i+ii] == undefined) {
				break
			}

			if (lines[i+ii].trim().startsWith("default")) {
				defaultBlockPresent = true
			}

			if (tabCount(lines[i]) != tabCount(lines[i+ii])) {
				// do nothing
			}
			else {
				if (!defaultBlockPresent) {
					const tt = "\t".repeat(tabCount(lines[i+ii]+1))
					lines[i+ii] = ""
						+ "\n" + tt + "\tdefault: { throw new Error(\"include a default block or catch all potential things\") }" + "\n"
						+ tt + "}"
				}

				break
			}
		}

	}

	if (Regex.simple(lines[i], "default {")) {
		const s = Regex.editIfMatch(lines[i], "default {", "default: {")
		lines[i] = "\t".repeat(tabCount(lines[i])) + s
	}

	if (lines[i].trim().startsWith("case ") && !lines[i].includes(":") && !lines[i].includes("{")) {
		throw new Error(lines[i] + " <--- Expected '{' after case value")
	}

	if (Regex.simple(lines[i], "case * {")) {
		if (!Regex.simple(lines[i], "case *: {")) {
			const s = Regex.editIfMatch(lines[i], "case * {", "case *: {")
			lines[i] = "\t".repeat(tabCount(lines[i])) + s
		}

		for (let ii = 1 ; true ; ii++) {
			if (tabCount(lines[i]) != tabCount(lines[i+ii])) {
			}
			else {
				lines[i+ii] = "\t".repeat(tabCount(lines[i])+1) + "break // auto added by transpiler" + "\n" + lines[i+ii]
				break
			}
		}

	}

}
