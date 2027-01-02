import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { runInNewContext } from "node:vm"
import { TranspileContent } from "../dev/transpiler/TranspileContent.js"

function fixture(options = {}, initialUrl = "http://localhost:5050/") {
	const file = new URL("../frontend/ui/page/Page.js", import.meta.url)
	const source = TranspileContent(file.pathname, readFileSync(file, "utf8"), [])
	const urlFile = new URL("../frontend/Url.js", import.meta.url)
	const urlSource = TranspileContent(urlFile.pathname, readFileSync(urlFile, "utf8"), [])
	const assertsFile = new URL("../frontend/ui/page/PageAsserts.js", import.meta.url)
	const assertsSource = TranspileContent(assertsFile.pathname, readFileSync(assertsFile, "utf8"), [])
	const layoutFile = new URL("../frontend/ui/layout/Layout.js", import.meta.url)
	const layoutSource = TranspileContent(layoutFile.pathname, readFileSync(layoutFile, "utf8"), [])
	const events = []
	const created = []
	const connections = []
	const components = new Map()
	const runtimeAssert = {
		notNull: value => assert.notEqual(value, null),
		string: value => assert.equal(typeof value, "string"),
		object: value => assert.equal(typeof value, "object"),
		bool: value => assert.equal(typeof value, "boolean"),
		method: value => assert.equal(typeof value, "function"),
		true: (value, message) => assert.ok(value, message),
		false: (value, message) => assert.ok(!value, message),
		value: (value, message) => {
			assert.ok(value, message)
			return value
		},
	}
	const disconnect = node => {
		if (node.parentNode) {
			const siblings = node.parentNode.childNodes
			siblings.splice(siblings.indexOf(node), 1)
			node.parentNode = null
		}
		setConnected(node, false)
	}
	const setConnected = (node, connected) => {
		if (node.isConnected != connected) {
			node.isConnected = connected
			connections.push([node.tag, connected])
		}
		if (connected && node.nodeType == 1) {
			node.ready ??= Promise.resolve().then(() => ({
				onToggle: async state => events.push(node.tag + ":" + state + ":toggle"),
				...(node.tag.endsWith("-page") ? options : {}),
			}))
		}
		for (const child of node.childNodes) {
			setConnected(child, connected)
		}
	}
	const createNode = (tag, nodeType = 1) => {
		const classes = new Set()
		const node = {
			tag,
			nodeType,
			isConnected: false,
			parentNode: null,
			childNodes: [],
			classList: { add: name => classes.add(name) },
			classes,
			style: {},
			get children() {
				return node.childNodes.filter(child => child.nodeType == 1)
			},
			whenReady: () => node.ready,
			whenLifecycleReady: () => Promise.resolve(),
			contains: child => node.childNodes.some(descendant => descendant == child || descendant.contains(child)),
			append: child => {
				disconnect(child)
				node.childNodes.push(child)
				child.parentNode = node
				setConnected(child, node.isConnected)
			},
			moveBefore: (child, reference) => {
				assert.equal(child.parentNode, node)
				node.childNodes.splice(node.childNodes.indexOf(child), 1)
				const index = reference == null ? node.childNodes.length : node.childNodes.indexOf(reference)
				node.childNodes.splice(index, 0, child)
			},
			before: child => {
				const parent = node.parentNode
				assert.ok(parent, "the page slot must have a parent")
				disconnect(child)
				parent.childNodes.splice(parent.childNodes.indexOf(node), 0, child)
				child.parentNode = parent
				setConnected(child, parent.isConnected)
			},
			remove: () => disconnect(node),
		}
		return node
	}
	const pageLayerContainer = createNode("pages")
	setConnected(pageLayerContainer, true)
	const browser = { location: { href: initialUrl } }
	Object.defineProperty(browser.location, "pathname", {
		get() { return new URL(this.href).pathname },
	})
	browser.history = {
		state: null,
		replaceState(state, title, href) {
			this.state = state
			browser.location.href = href
		},
	}
	const { Page, Layout, Url } = runInNewContext(`
		Object.defineProperties(Array.prototype, {
			empty: { get() { return this.length == 0 } },
			notEmpty: { get() { return !this.empty } },
			last: { get() { Assert.true(this.length > 0); return this.at(-1) } },
		})
		${urlSource.replace("export class", "class")}
		${assertsSource.replace("export class", "class")}
		${layoutSource.replace("export class", "class")}
		${source.replace("export class", "class")}
		({ Page, Layout, Url })
	`, {
		window: browser,
		URL,
		Assert: runtimeAssert,
		SuperClass: class {},
		IfCondition: { validate: value => {
			assert.notEqual(typeof value, "function", "control flow must not receive callbacks")
			return Boolean(value)
		} },
		customElements: { get: tag => components.get(tag) ?? (tag.endsWith("-layout") ? class {} : undefined) },
		PageTransition: {
			prepare() {},
			cancel() {},
			open() { return Promise.resolve() },
			close() { return Promise.resolve() },
		},
		document: {
			createComment: () => createNode("#comment", 8),
			createElement: tag => createNode(tag),
			getElementById: id => id == "pages" ? pageLayerContainer : null,
		},
		H: { create: tag => {
			const page = createNode(tag)
			created.push(page)
			return page
		} },
		Dom: { add: (element, parent) => parent.append(element) },
		UserInput: { disable() {}, enable() {} },
		PromiseQueue: () => {
			let pending = Promise.resolve()
			return { add: callback => {
				const result = pending.then(callback)
				pending = result.catch(() => {})
				return result
			} }
		},
	})
	const registerPage = (tag, component) => {
		const customElementClass = class {}
		customElementClass.page = component.page ?? null
		components.set(tag, customElementClass)
	}
	for (const tag of ["hub-page", "game-page"]) {
		registerPage(tag, { page: { persistOnClose: tag == "hub-page", assertKeyPresent() {} } })
	}
	return { Page, Layout, Url, events, created, connections, createNode, pageLayerContainer, registerPage, components, browser }
}

test("page opens add layers and closing the top reveals the connected page below", async () => {
	const { Page, events } = fixture()
	await Page.open("hub-page")
	const hub = Page.active.page
	const hubLayer = Page.visiblePages[0].layer

	await Page.open("game-page")
	const game = Page.active.page
	assert.deepEqual(Array.from(Page.visiblePages, page => page.tag), ["hub-page", "game-page"])
	assert.equal(hub.isConnected, true)
	assert.equal(game.isConnected, true)
	assert.equal(Page.visiblePages[0].layer, hubLayer)
	assert.equal(hubLayer.style.zIndex, undefined)
	assert.equal(Page.visiblePages[1].layer.style.zIndex, undefined)

	await Page.close("done")
	assert.equal(Page.activeTag, "hub-page")
	assert.equal(Page.active.page, hub)
	assert.equal(hub.isConnected, true)
	assert.equal(game.isConnected, false)
	assert.equal(Page.visiblePages.length, 1)
	assert.deepEqual(events, [
		"hub-page:open:toggle",
		"hub-page:close:toggle",
		"game-page:open:toggle",
		"game-page:close:toggle",
		"hub-page:open:toggle",
	])
})

test("outgoing and incoming animation hooks run concurrently in each direction", async () => {
	const { Page, components } = fixture()
	const events = []
	let finishClose
	let finishOpen
	components.get("game-page").page.onOpen = async () => {
		events.push("game-open")
		await new Promise(resolve => finishOpen = resolve)
	}
	await Page.open("hub-page")
	Page.pages["hub-page"].onClose = async () => {
		events.push("hub-close")
		await new Promise(resolve => finishClose = resolve)
	}

	const opening = Page.open("game-page")
	await new Promise(resolve => setTimeout(resolve, 0))
	assert.deepEqual(events, ["hub-close", "game-open"])
	finishClose()
	finishOpen()
	await opening

	let finishGameClose
	let finishHubOpen
	Page.pages["game-page"].onClose = async () => {
		events.push("game-close")
		await new Promise(resolve => finishGameClose = resolve)
	}
	Page.pages["hub-page"].onOpen = async () => {
		events.push("hub-open")
		await new Promise(resolve => finishHubOpen = resolve)
	}

	const closing = Page.close()
	await new Promise(resolve => setTimeout(resolve, 0))
	assert.deepEqual(events, ["hub-close", "game-open", "game-close", "hub-open"])
	finishGameClose()
	finishHubOpen()
	await closing
})

test("closed nonpersistent pages release their elements and can be opened again", async () => {
	const { Page } = fixture()
	await Page.open("game-page")
	const first = Page.active.page
	await assert.rejects(Page.open("game-page"), /page is already visible/)
	await Page.close()
	assert.equal(Page.activeTag, null)
	assert.equal(first.isConnected, false)
	assert.equal(Page.pages["game-page"].page, null)
	assert.equal(Page.pages["game-page"].options, null)

	await Page.open("game-page")
	assert.notEqual(Page.active.page, first)
})

test("page hooks receive adjacent elements and args are assigned to the page", async () => {
	const { Page, registerPage } = fixture()
	let opened
	let closed
	registerPage("hook-page", {
		page: {
			persistOnClose: false,
			onOpen: ({ html, oldHtml }) => opened = { html, oldHtml },
			onClose: ({ html, newHtml }) => closed = { html, newHtml },
			assertKeyPresent() {},
		},
	})

	await Page.open("hub-page")
	const hub = Page.active.page
	await Page.open("hook-page", { value: 7 })
	const hook = Page.active.page
	assert.equal(opened.html, hook)
	assert.equal(opened.oldHtml, hub)
	assert.deepEqual(hook.args, { value: 7 })
	assert.deepEqual(hook.openArgs, { value: 7 })

	await Page.close()
	assert.equal(closed.html, hook)
	assert.equal(closed.newHtml, hub)
})

test("registration validates page metadata and navigation tags", async () => {
	const { Page, registerPage } = fixture()
	assert.equal(Page.init, undefined)
	assert.deepEqual(Object.keys(Page.pages), [])
	registerPage("missing-page", { assertKeyPresent(key) {
		assert.ok(Object.hasOwn(this, key))
	} })
	registerPage("invalid-page", { page: { persistOnClose: "yes", assertKeyPresent() {} } })
	await assert.rejects(Page.open("missing-page"), /include page/)
	await assert.rejects(Page.open("invalid-page"))
	await assert.rejects(Page.open("unknown-page"), /Unknown page/)
	await assert.rejects(Page.open("hub-card"))
})

test("pages sharing a layout remain stacked until the last layer closes", async () => {
	const { Page, Layout, pageLayerContainer, registerPage } = fixture()
	registerPage("map-page", { page: { persistOnClose: true, layout: "pretty-layout", assertKeyPresent() {} } })
	registerPage("story-page", { page: { persistOnClose: true, layout: "pretty-layout", assertKeyPresent() {} } })
	registerPage("other-page", { page: { persistOnClose: true, layout: "other-layout", assertKeyPresent() {} } })
	registerPage("map-again-page", { page: { persistOnClose: true, layout: "pretty-layout", assertKeyPresent() {} } })
	await Page.open("map-page")
	const layout = Layout.pretty
	const map = Page.active.page
	assert.ok(Page.visiblePages.last.layer.classes.has("page-layer-in-layout"))
	await Page.open("story-page")
	const story = Page.active.page
	assert.equal(layout.isConnected, true)
	assert.equal(map.isConnected, true)
	assert.equal(story.isConnected, true)
	assert.equal(layout.children.length, 2)

	await Page.close()
	assert.equal(Page.active.page, map)
	assert.equal(layout.isConnected, true)
	await Page.open("other-page")
	const otherLayout = Layout.other
	assert.deepEqual(Array.from(pageLayerContainer.children), [layout, otherLayout])
	await Page.open("map-again-page")
	assert.equal(Page.active.page.isConnected, true)
	assert.equal(map.isConnected, true)
	assert.deepEqual(Array.from(pageLayerContainer.children), [otherLayout, layout])
	assert.equal(layout.style.zIndex, undefined)
	assert.equal(otherLayout.style.zIndex, undefined)
	await Page.close()
	assert.equal(Page.activeTag, "other-page")
	assert.equal(map.isConnected, true)
	assert.deepEqual(Array.from(pageLayerContainer.children), [layout, otherLayout])
	await Page.close()
	assert.equal(layout.isConnected, true)
	assert.equal(otherLayout.isConnected, false)
	assert.equal(Page.active.page, map)
	await Page.close()
	assert.equal(layout.isConnected, false)
})

test("rapid opens serialize and update the route while preserving query and fragment", async () => {
	const { Page, browser } = fixture({}, "http://localhost:5050/game-page?keep=yes#details")
	await Promise.all([Page.open("game-page"), Page.open("hub-page")])
	assert.deepEqual(Array.from(Page.visiblePages, page => page.tag), ["game-page", "hub-page"])
	assert.equal(Page.activeTag, "hub-page")
	assert.equal(new URL(browser.location.href).pathname, "/hub-page")
	assert.equal(new URL(browser.location.href).search, "?keep=yes")
	assert.equal(new URL(browser.location.href).hash, "#details")
	await Page.close()
	assert.equal(new URL(browser.location.href).pathname, "/game-page")
	await Page.close()
	assert.equal(new URL(browser.location.href).pathname, "/")
})

test("openAndAwaitClose waits for its page to close and keeps the previous layer mounted", async () => {
	const { Page, browser } = fixture({}, "http://localhost:5050/hub-page?keep=yes#return")
	await Page.open("hub-page")
	const hub = Page.active.page
	const waiting = Page.openAndAwaitClose("game-page")
	await new Promise(resolve => setTimeout(resolve, 0))
	assert.equal(Page.activeTag, "game-page")
	assert.equal(hub.isConnected, true)
	assert.equal(new URL(browser.location.href).pathname, "/game-page")
	await Page.close("done")
	assert.equal(await waiting, "done")
	assert.equal(Page.activeTag, "hub-page")
	assert.equal(hub.isConnected, true)
	assert.equal(new URL(browser.location.href).pathname, "/hub-page")
	assert.equal(new URL(browser.location.href).search, "?keep=yes")
	assert.equal(new URL(browser.location.href).hash, "#return")
})

test("setup failures clean up the new layer", async () => {
	const failure = new Error("setup failed")
	const { Page, created } = fixture({
		get onToggle() {
			throw failure
		},
	})
	await assert.rejects(Page.open("game-page"), error => error == failure)
	assert.equal(Page.activeTag, null)
	assert.equal(created[1].isConnected, false)
})
