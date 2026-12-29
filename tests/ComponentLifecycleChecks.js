import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { TranspileContent } from "../dev/transpiler/TranspileContent.js"

function loadClass(fileName, className, dependencies) {
	const file = new URL(`../frontend/ui/html/register-custom-web-component/${fileName}`, import.meta.url)
	const source = TranspileContent(file.pathname, readFileSync(file, "utf8"), [])
		.replace("export class", "class")
	const values = { SuperClass: class {}, ...dependencies }
	return new Function(...Object.keys(values), source + `\nreturn ${className}`)(...Object.values(values))
}

function loadFunction(fileName, functionName, dependencies) {
	const file = new URL(`../frontend/ui/html/register-custom-web-component/${fileName}`, import.meta.url)
	const source = TranspileContent(file.pathname, readFileSync(file, "utf8"), [])
		.replace("export async function", "async function")
		.replace("export function", "function")
	const values = { SuperClass: class {}, ...dependencies }
	return new Function(...Object.keys(values), source + `\nreturn ${functionName}`)(...Object.values(values))
}

async function fixture(definition) {
	class Element {
		childNodes = []
		attributes = []
		isConnected = false
		classList = { add() {} }
		replaceChildren() {}
		querySelectorAll() {
			return []
		}
		getAttribute() {
			return null
		}

		walk() {}
		remove() {
			const parent = this.parentNode
			const removal = this.isConnected && typeof this.onRemove == "function"
				? this.onRemove({ element: this, parent })
				: null
			return Promise.resolve(removal).then(() => {
				if (this.parentNode == parent) {
					this.isConnected = false
				}
				return this
			})
		}
	}
	const document = {
		createElement: () => ({
			content: {
				append() {},
				cloneNode() {
					return { firstElementChild: { attributes: [] }, querySelectorAll: () => [] }
				},
			},
		}),
	}
	const DOMParser = class {
		parseFromString() {
			return { body: { children: [] } }
		}
	}
	const CustomElementHelper = { createSetState: element => state => element.currentState = state, exposeChildElements() {} }
	const InjectAttributeLogicToHtml = () => {}
	const PromiseQueue = () => {
		let pending = Promise.resolve()
		return { add: callback => pending = pending.then(callback) }
	}
	const IfCondition = { validate: Boolean }
	const A = {
		method: value => typeof value == "function",
		promise: value => value != null && typeof value.then == "function",
		string: value => typeof value == "string",
		value: value => value != null,
	}
	const Assert = {
		notNull: value => assert.notEqual(value, null),
		string: value => assert.equal(typeof value, "string"),
		value: value => assert.ok(value),
		object: value => assert.equal(Object.getPrototypeOf(value), Object.prototype),
		false: (value, message) => assert.ok(!value, message),
	}
	const sharedDependencies = { A, Assert, IfCondition }
	const CustomElementOptions = loadClass("CustomElementOptions.js", "CustomElementOptions", sharedDependencies)
	const CustomElementTemplate = loadClass("CustomElementTemplate.js", "CustomElementTemplate", {
		document,
		DOMParser,
		Node: { ELEMENT_NODE: 1 },
		Assert,
		InjectAttributeLogicToHtml,
		IfCondition,
	})
	const CustomElementSetup = loadFunction("CustomElementSetup.js", "CustomElementSetup", {
		CustomElementOptions,
		CustomElementTemplate,
		CustomElementHelper,
		InjectAttributeLogicToHtml,
		...sharedDependencies,
	})
	const CustomElementClass = loadFunction("CustomElementClass.js", "CustomElementClass", {
		HTMLElement: Element,
		CustomElementOptions,
		CustomElementSetup,
		PromiseQueue,
		A,
		Assert,
		IfCondition,
	})
	const template = CustomElementTemplate.create("")
	const ElementClass = CustomElementClass("lifecycle-example", template, definition)
	return () => new ElementClass()
}

async function connect(element) {
	element.isConnected = true
	await element.connectedCallback()
}

async function disconnect(element) {
	element.isConnected = false
	await element.disconnectedCallback()
}

test("onDomRemove is awaited before an element detaches", async () => {
	const events = []
	let finishRemoval
	const removalGate = new Promise(resolve => finishRemoval = resolve)
	const create = await fixture({
		onDomRemove: async ({ html, args }) => {
			assert.equal(args, "open args")
			assert.equal(html.isConnected, true)
			events.push("start")
			await removalGate
			events.push("finish")
		},
	})
	const element = create()
	await connect(element)
	element.args = "open args"

	const removal = element.remove()
	await new Promise(resolve => setTimeout(resolve, 0))
	assert.deepEqual(events, ["start"])
	assert.equal(element.isConnected, true)
	const overlappingRemoval = element.remove()
	assert.equal(element.isConnected, true)

	finishRemoval()
	await Promise.all([removal, overlappingRemoval])
	assert.deepEqual(events, ["start", "finish"])
	assert.equal(element.isConnected, false)
	await disconnect(element)

	assert.deepEqual(events, ["start", "finish"])
})

test("object-style callbacks are bound to their component instance", async () => {
	const calls = []
	const create = await fixture({
		state: element => {
			calls.push(["state", element])
			return "ready"
		},
		methods: { save: (element, value) => calls.push(["method", element, value]) },
		onHoverShow: { info: (element, detail) => calls.push(["hover", element, detail]) },
	})
	const element = create()
	await connect(element)
	const options = await element.whenReady()
	options.methods.save("value")
	options.onHoverShow.info("detail")
	assert.deepEqual(calls, [
		["state", element],
		["method", element, "value"],
		["hover", element, "detail"],
	])
})

test("option factories can create private helpers and return component options", async () => {
	const calls = []
	const create = await fixture(({ html }) => {
		const value = "ready"
		return {
			onFirstDomAdd: () => calls.push([html, value]),
		}
	})
	const element = create()
	await connect(element)
	assert.deepEqual(calls, [[element, "ready"]])
})

test("onFirstDomAdd runs once before onDomAdd while onDomAdd runs for every connection", async () => {
	const events = []
	const create = await fixture({
		onFirstDomAdd: async ({ html }) => events.push(["first", html]),
		onDomAdd: async ({ html }) => events.push(["add", html]),
		onDomRemove: async ({ html }) => events.push(["remove", html]),
	})
	const element = create()
	assert.deepEqual(events, [])
	await connect(element)
	await disconnect(element)
	await connect(element)
	assert.deepEqual(events, [
		["first", element],
		["add", element],
		["remove", element],
		["add", element],
	])
})

test("async setup functions run once on connection and can create private state", async () => {
	let calls = 0
	const create = await fixture(async ({ html, setState }) => {
		calls += 1
		assert.equal(html.isConnected, true)
		assert.equal(typeof setState, "function")
		const value = calls
		return { onFirstDomAdd: () => setState(`ready-${value}`) }
	})
	const element = create()
	assert.equal(calls, 0)
	await connect(element)
	assert.equal(calls, 1)
	assert.equal(element.currentState, "ready-1")
	await disconnect(element)
	await connect(element)
	assert.equal(calls, 1)
	assert.equal(element.currentState, "ready-1")
})

test("template-only components construct and connect without a paired module", async () => {
	const create = await fixture()
	const element = create()
	await connect(element)
	assert.deepEqual(await element.whenReady(), {})
})

