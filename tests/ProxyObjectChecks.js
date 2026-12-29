import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { TranspileContent } from "../dev/transpiler/TranspileContent.js"

const file = new URL("../shared/tools/utils/ProxyObject.js", import.meta.url)
const source = TranspileContent(file.pathname, readFileSync(file, "utf8"), []).replace("export function", "function")
const ProxyObject = new Function("Assert", "IfCondition", source + "\nreturn ProxyObject")(
	{ notNull: value => value },
	{ validate: Boolean },
)

test("ProxyObject copies top-level fields and methods onto its target", () => {
	const assignments = []
	const object = ProxyObject({
		count: 0,
		increment() {
			this.count++
		},
		onPropertySet: (property, value) => assignments.push([property, value]),
	})

	object.increment()

	assert.equal(object.count, 1)
	assert.deepEqual(assignments, [["count", 1]])
})
