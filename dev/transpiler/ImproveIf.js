import { Regex } from "../Regex.js"
import { ConvertControlFlowSyntax } from "../ConvertControlFlowSyntax.js"

function tabCount(str) {
	return (str.match(/\t/g) || []).length
}

export function ImproveIf(lines, i) {
	const parenthesizedIf = lines[i].match(/^\s*(?:if|else if)\s*\(/)
	if (parenthesizedIf != null
		&& ConvertControlFlowSyntax.matchingParenthesis(lines[i], parenthesizedIf[0].lastIndexOf("(")) == -1) {
		return
	}

	if (ConvertControlFlowSyntax.line(lines[i]) != lines[i]) {
		return
	}

	if (Regex.simple(lines[i], "else if * {")) {
		const s = Regex.editIfMatch(lines[i],
			"else if * {",
			"else if (IfCondition.validate(*)) {")

		const tabs = "\t".repeat(tabCount(lines[i]))
		lines[i] = tabs + s
	}
	else if (Regex.simple(lines[i], "if * {")) {
		const s = Regex.editIfMatch(lines[i],
			"if * {",
			"if (IfCondition.validate(*)) {")


		const tabs = "\t".repeat(tabCount(lines[i]))
		lines[i] = tabs + s
	}
	else if (Regex.simple(lines[i], "if *") || Regex.simple(lines[i], "else if *")) {
		throw new Error(lines[i] + " <--- Expected '{' Here. Only Single Line Ifs Are Allowed!")
	}
}
