import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { runInNewContext } from "node:vm"
import { TranspileContent } from "../dev/transpiler/TranspileContent.js"

function fixture() {
	const file = new URL("../frontend/ui/Overlay.js", import.meta.url)
	const source = TranspileContent(file.pathname, readFileSync(file, "utf8"), [])
	const body = createNode("body")
	const components = []
	const runtimeAssert = {
		notNull: value => assert.notEqual(value, null),
		string: value => assert.equal(typeof value, "string"),
		true: (value, message) => assert.ok(value, message),
		false: (value, message) => assert.ok(!value, message),
	}
	const { Overlay } = runInNewContext(`
		${source.replace("export class", "class")}
		({ Overlay })
	`, {
		Assert: runtimeAssert,
		Dom: { add: element => body.append(element) },
		H: { create: name => {
			const component = createNode(name)
			components.push(component)
			return component
		} },
		IfCondition: { validate: value => {
			assert.notEqual(typeof value, "function", "control flow must not receive callbacks")
			return Boolean(value)
		} },
		SuperClass: class {},
		PromiseQueue: () => {
			let pending = Promise.resolve()
			return { add: callback => {
				const result = pending.then(callback)
				pending = result.catch(() => {})
				return result
			} }
		},
		TryOrNull: async callback => {
			try {
				return await callback()
			}
			catch {}
		},
		document: { createElement: createNode },
	})

	return { Overlay, body, components }
}

function createNode(tag) {
	const node = {
		tag,
		style: {},
		attributes: new Set(),
		classList: { add() {} },
		children: [],
		parentNode: null,
		args: null,
		openArgs: null,
		append(child) {
			child.remove()
			this.children.push(child)
			child.parentNode = this
		},
		setAttribute(name) {
			this.attributes.add(name)
		},
		contains(child) {
			return child == this || this.children.some(descendant => descendant.contains(child))
		},
		remove() {
			if (this.parentNode) {
				const siblings = this.parentNode.children
				siblings.splice(siblings.indexOf(this), 1)
				this.parentNode = null
			}
			return Promise.resolve(this)
		},
		whenReady: () => Promise.resolve(),
		whenLifecycleReady: () => Promise.resolve(),
	}
	return node
}

test("overlays can be stacked, and a close control removes its own overlay", async () => {
	const { Overlay, body, components } = fixture()
	Overlay.init("hello-overlay")

	const first = await Overlay.open("hello-overlay", "First")
	const second = await Overlay.open("hello-overlay", "Second")
	const firstLayer = body.children[0]
	const secondLayer = body.children[1]
	const closeButton = createNode("button")
	first.append(closeButton)

	assert.equal(Overlay.openOverlays.length, 2)
	assert.deepEqual(components.map(component => component.args), ["First", "Second"])
	assert.deepEqual(body.children, [firstLayer, secondLayer])
	assert.equal(firstLayer.tag, "div-fixed")
	assert.deepEqual([...firstLayer.attributes], ["center-content", "allow-click-through"])
	assert.deepEqual([...first.attributes], [])
	assert.equal(first.style.display, "contents")
	assert.equal("zIndex" in firstLayer.style, false)

	await Overlay.close(closeButton)
	assert.deepEqual(body.children, [secondLayer])
	assert.equal(Overlay.openOverlays.length, 1)

	await Overlay.close()
	assert.equal(body.children.length, 0)
	assert.equal(Overlay.openOverlays.length, 0)
})

test("only registered overlay components can be opened", async () => {
	const { Overlay } = fixture()
	await assert.rejects(Overlay.open("missing-overlay"), /Unknown overlay/)
})
