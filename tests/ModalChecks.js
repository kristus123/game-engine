import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { runInNewContext } from "node:vm"
import { TranspileContent } from "../dev/transpiler/TranspileContent.js"

function fixture() {
	const file = new URL("../frontend/ui/modal/Modal.js", import.meta.url)
	const source = TranspileContent(file.pathname, readFileSync(file, "utf8"), [])
	const body = createNode("body")
	const failure = new Error("modal setup failed")
	const { Modal } = runInNewContext(`
		Object.defineProperties(Array.prototype, {
			notEmpty: { get() { return this.length > 0 } },
			last: { get() { return this.at(-1) } },
		})
		${source.replace("export class", "class")}
		({ Modal })
	`, {
		Assert: {
			notNull: value => assert.notEqual(value, null),
			string: value => assert.equal(typeof value, "string"),
			true: (value, message) => assert.ok(value, message),
			false: (value, message) => assert.ok(!value, message),
		},
		Dom: { add: (element, parent) => parent.append(element) },
		document: { getElementById: id => id == "modals" ? body : null },
		H: { create: (tag, options={}) => {
			const node = createNode(tag)
			for (const attribute of options.attributes ?? []) {
				node.attributes.add(attribute)
			}
			if (tag == "broken-modal") {
				node.whenReady = () => Promise.reject(failure)
			}
			return node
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
	})
	return { Modal, body, failure }
}

function createNode(tag) {
	const node = {
		tag,
		style: {},
		attributes: new Set(),
		classes: new Set(),
		classList: { add(name) { node.classes.add(name) } },
		children: [],
		parentNode: null,
		args: null,
		openArgs: null,
		append(child) {
			child.remove()
			this.children.push(child)
			child.parentNode = this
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

test("modal layers stack, preserve args, and openAndAwaitClose resolves the close value", async () => {
	const { Modal, body } = fixture()
	Modal.init("confirm-modal")

	const first = await Modal.open("confirm-modal", "First")
	const second = await Modal.open("confirm-modal", "Second")
	const firstLayer = body.children[0]
	const secondLayer = body.children[1]
	assert.deepEqual(body.children, [firstLayer, secondLayer])
	assert.deepEqual([...firstLayer.classes], ["modal-layer"])
	assert.equal(firstLayer.style.zIndex, undefined)
	assert.equal(secondLayer.style.zIndex, undefined)
	assert.equal(first.args, "First")
	assert.equal(second.openArgs, "Second")

	const waiting = Modal.openAndAwaitClose("confirm-modal", { question: "continue?" })
	await new Promise(resolve => setTimeout(resolve, 0))
	assert.equal(Modal.openModals.length, 3)
	assert.deepEqual(Modal.openModals.last.component.args, { question: "continue?" })
	await Modal.close("accepted")
	assert.equal(await waiting, "accepted")
	assert.deepEqual(body.children, [firstLayer, secondLayer])

	await Modal.close()
	await Modal.close()
	assert.equal(body.children.length, 0)
	assert.equal(Modal.openModals.length, 0)
})

test("only registered modal components can be opened and setup errors clean up", async () => {
	const { Modal, body, failure } = fixture()
	await assert.rejects(Modal.open("missing-modal"), /Unknown modal/)
	Modal.init("broken-modal")
	await assert.rejects(Modal.open("broken-modal"), error => error == failure)
	assert.equal(body.children.length, 0)
	assert.equal(Modal.openModals.length, 0)
	await assert.rejects(Modal.close(), /no modal is open/)
})
