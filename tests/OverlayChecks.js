import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { runInNewContext } from "node:vm"
import { TranspileContent } from "../dev/transpiler/TranspileContent.js"

function loadH(onCreate=() => {}) {
	const file = new URL("../frontend/ui/html/H.js", import.meta.url)
	const source = TranspileContent(file.pathname, readFileSync(file, "utf8"), [])
		.replace("export class", "class")
	return new Function("document", "SuperClass", "Assert", source + "\nreturn H")({
		createElement: tag => {
			const element = createNode(tag)
			onCreate(element)
			return element
		},
	}, class {}, { notNull: value => assert.ok(value != null) })
}

function fixture() {
	const file = new URL("../frontend/ui/Overlay.js", import.meta.url)
	const source = TranspileContent(file.pathname, readFileSync(file, "utf8"), [])
	const body = createNode("body")
	const components = []
	const h = loadH(component => {
		if (component.tag.endsWith("-overlay")) {
			components.push(component)
		}
	})
	const H = {
		create: (name, options={}) => h.create(name, { slots: new Map(), data: new Map(), ...options }),
	}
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
		Dom: { add: (element, parent) => parent.append(element) },
		document: { getElementById: id => id == "overlays" ? body : null },
		H,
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
		attributeValues: new Map(),
		onClick(callback) {
			this.clickCallback = callback
		},
		append(child) {
			child.remove()
			this.children.push(child)
			child.parentNode = this
		},
		setAttribute(name, value="") {
			this.attributes.add(name)
			this.attributeValues.set(name, value)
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

test("H.create accepts bare attributes and attributes with values", () => {
	const H = loadH()
	const emptyAttributes = H.create("div-fixed", { attributes: ["center-content", "allow-click-through"], slots: new Map(), data: new Map() })
	const valuedAttributes = H.create("button", { attributes: { title: "close" }, slots: new Map(), data: new Map() })
	assert.deepEqual([...emptyAttributes.attributes], ["center-content", "allow-click-through"])
	assert.equal(valuedAttributes.attributeValues.get("title"), "close")
})

test("overlays can be stacked, and a close control removes its own overlay", async () => {
	const { Overlay, body, components } = fixture()

	const first = await Overlay.openMid("hello-overlay", "First")
	const second = await Overlay.openMid("hello-overlay", "Second")
	const firstLayer = body.children[0]
	const secondLayer = body.children[1]
	const closeButton = createNode("button")
	first.append(closeButton)

	assert.equal(Overlay.openOverlays.length, 2)
	assert.deepEqual(components.map(component => component.args), ["First", "Second"])
	assert.deepEqual(body.children, [firstLayer, secondLayer])
	assert.equal(firstLayer.tag, "div-fixed")
	assert.deepEqual([...firstLayer.attributes], ["overlay-mid", "allow-click-through"])
	assert.deepEqual([...first.attributes], [])
	assert.equal(first.style.display, "contents")
	assert.equal(firstLayer.style.zIndex, undefined)
	assert.equal(secondLayer.style.zIndex, undefined)

	await Overlay.close(closeButton)
	assert.deepEqual(body.children, [secondLayer])
	assert.equal(Overlay.openOverlays.length, 1)

	await Overlay.close()
	assert.equal(body.children.length, 0)
	assert.equal(Overlay.openOverlays.length, 0)
})

test("overlay open accepts any tag or an existing HTML element without registration", async () => {
	const { Overlay, body } = fixture()
	const args = { value: 7 }
	const created = await Overlay.open("any-component", args)
	assert.equal(created.tag, "any-component")
	assert.equal(created.args, args)
	assert.equal(created.openArgs, args)
	assert.deepEqual([...body.children[0].attributes], ["overlay-mid", "allow-click-through"])
	await Overlay.close(created)

	const supplied = createNode("supplied-component")
	delete supplied.whenReady
	delete supplied.whenLifecycleReady
	const opened = await Overlay.open(supplied, args, "overlay-top")
	assert.equal(opened, supplied)
	assert.equal(supplied.args, args)
	assert.equal(supplied.openArgs, args)
	assert.deepEqual([...body.children[0].attributes], ["overlay-top", "allow-click-through"])
	await Overlay.close(supplied)
	assert.equal(body.children.length, 0)
})

test("position helpers place overlays at each screen edge and corner", async () => {
	const { Overlay, body } = fixture()
	const positions = {
		openTopLeft: "overlay-top-left",
		openTop: "overlay-top",
		openTopRight: "overlay-top-right",
		openLeft: "overlay-left",
		openMid: "overlay-mid",
		openRight: "overlay-right",
		openBotLeft: "overlay-bot-left",
		openBot: "overlay-bot",
		openBotRight: "overlay-bot-right",
	}

	assert.equal(typeof Overlay.open, "function")
	for (const [method, position] of Object.entries(positions)) {
		const component = await Overlay[method]("hello-overlay", method)
		const layer = body.children.at(-1)
		assert.deepEqual([...layer.attributes], [position, "allow-click-through"], method)
		assert.equal("alignItems" in layer.style, false)
		assert.equal("justifyContent" in layer.style, false)
		assert.equal(component.args, method)
		await Overlay.close(component)
	}
	assert.equal(body.children.length, 0)
})
