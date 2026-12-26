import assert from "node:assert/strict"
import { test } from "node:test"
import { ProxyObject } from "../../shared/tools/utils/ProxyObject.js"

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
