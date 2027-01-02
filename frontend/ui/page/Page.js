export class Page {

	static pages = {}

	static visiblePages = []

	static navigation = PromiseQueue()

	static get activeTag() {
		return this.visiblePages.empty ? null : this.visiblePages.last.tag
	}

	static get active() {
		Assert.value(this.activeTag)
		return this.pages[this.activeTag]
	}

	static async open(tag, args=null) { // allow-null
		return this._openPage(tag, args)
	}

	static async openAndAwaitClose(tag, args=null) { // allow-null
		let resolve
		let reject
		const promise = new Promise((resolvePromise, rejectPromise) => {
			resolve = result => resolvePromise({ result })
			reject = rejectPromise
		})
		promise.catch(() => {})
		const closeWaiter = { promise, resolve, reject }
		await this._openPage(tag, args, closeWaiter)
		return (await closeWaiter.promise).result
	}

	static async _openPage(tag, args=null, closeWaiter=null) { // allow-null
		return this.navigation.add(async () => {
			UserInput.disable()
			const previousUrl = Url.pageTag
			let page
			let pageElement
			let layer
			let visiblePage
			const oldVisiblePage = this.visiblePages.empty ? null : this.visiblePages.last
			const oldPage = oldVisiblePage == null ? null : this.pages[oldVisiblePage.tag]
			const oldHtml = oldPage?.page ?? null
			const oldLayout = oldVisiblePage?.layoutElement ?? Layout.init(null)
			let layoutElement = oldLayout

			try {
				Assert.string(tag)
				const component = customElements.get(tag)
				Assert.value(component, `Unknown page: ${tag}`)
				Assert.value(component.page, "you need to include page: {} in the default export of " + tag)
				page = this.pages[tag]
				if !page {
					const o = component.page
					PageAsserts.validate(tag, o)
					page = this.pages[tag] = {
						page: o.persistOnClose ? H.create(tag) : null,
						persistOnClose: o.persistOnClose,
						layout: o.layout ?? null,
						onOpen: o.onOpen ?? null,
						onClose: o.onClose ?? null,
						options: null,
					}
				}
				Assert.false(this.visiblePages.some(visiblePage => visiblePage.tag == tag), "page is already visible")

				layoutElement = Layout.init(page.layout)
				pageElement = page.persistOnClose ? page.page : H.create(tag)
				PageTransition.prepare(pageElement)
				if (layoutElement != oldLayout) {
					PageTransition.prepare(layoutElement)
				}
				layer = document.createElement("div-fixed")
				layer.classList.add("page-layer")
				layer.classList.add("page-layer-in-layout")
				layer.append(pageElement)

				page.page = pageElement
				pageElement.args = args
				pageElement.openArgs = args

				if !layoutElement.isConnected {
					Dom.add(layoutElement, document.getElementById("pages"))
				}
				else if layoutElement != oldLayout {
					// The active layout is last in the DOM, so native paint order stacks it above other layouts.
					const pagesRoot = document.getElementById("pages")
					if pagesRoot.children[pagesRoot.children.length - 1] != layoutElement {
						if pagesRoot.moveBefore != null {
							pagesRoot.moveBefore(layoutElement, null)
						}
						else {
							pagesRoot.append(layoutElement)
						}
					}
				}
				await layoutElement.whenReady()
				Layout.attach(page.layout, layer)
				await layoutElement.whenLifecycleReady()

				page.options = await pageElement.whenReady()
				visiblePage = { tag, layer, layoutElement, closeWaiter }
				this.visiblePages.push(visiblePage)

				await pageElement.whenLifecycleReady()
				Url.pageTag = tag
				await Promise.all([
					oldPage?.onClose?.({ html: oldHtml, newHtml: pageElement, layout: oldLayout }),
					page.onOpen?.({ html: pageElement, oldHtml, layout: layoutElement }),
					oldPage?.options.onToggle?.("close"),
					page.options.onToggle?.("open", args),
					PageTransition.open(pageElement, oldLayout, layoutElement),
				])
			}
			catch (error) {
				PageTransition.cancel(pageElement)
				if (layoutElement != oldLayout) {
					PageTransition.cancel(layoutElement)
				}
				if (visiblePage) {
					const index = this.visiblePages.indexOf(visiblePage)
					if index >= 0 {
						this.visiblePages.splice(index, 1)
					}
				}

				if (pageElement) {
					if (layer?.isConnected) {
						await layer.remove()
						await pageElement.whenLifecycleReady()
					}
					if (layoutElement.isConnected && !this.visiblePages.some(openPage => openPage.layoutElement == layoutElement)) {
						await layoutElement.remove()
						await layoutElement.whenLifecycleReady()
					}
					if (!page.persistOnClose) {
						page.page = null
					}
					page.options = null
				}
				if oldVisiblePage && oldLayout.isConnected {
					const pagesRoot = document.getElementById("pages")
					if pagesRoot.children[pagesRoot.children.length - 1] != oldLayout {
						if pagesRoot.moveBefore != null {
							pagesRoot.moveBefore(oldLayout, null)
						}
						else {
							pagesRoot.append(oldLayout)
						}
					}
				}
				Url.pageTag = previousUrl
				closeWaiter?.reject(error)
				throw error
			}
			finally {
				UserInput.enable()
			}
		})
	}

	static async close(result=undefined) { // allow-null
		return this.navigation.add(async () => {
			UserInput.disable()
			try {
				Assert.false(this.visiblePages.empty, "no page is active")

				const visiblePage = this.visiblePages.last
				const page = this.pages[visiblePage.tag]
				const nextVisiblePage = this.visiblePages.length < 2 ? null : this.visiblePages[this.visiblePages.length - 2]
				const newHtml = nextVisiblePage == null ? null : this.pages[nextVisiblePage.tag].page
				const nextPage = nextVisiblePage == null ? null : this.pages[nextVisiblePage.tag]
				const nextLayout = nextVisiblePage?.layoutElement ?? Layout.init(null)

				try {
					await Promise.all([
						page.onClose?.({ html: page.page, newHtml, layout: visiblePage.layoutElement }),
						nextPage?.onOpen?.({ html: newHtml, oldHtml: page.page, layout: nextLayout }),
						page.options.onToggle?.("close", result),
						nextPage?.options.onToggle?.("open", newHtml.openArgs),
						PageTransition.close(page.page, newHtml, visiblePage.layoutElement, nextLayout),
					])
					await visiblePage.layer.remove()
					await page.page.whenLifecycleReady()

					this.visiblePages.pop()
					if !this.visiblePages.some(openPage => openPage.layoutElement == visiblePage.layoutElement) {
						await visiblePage.layoutElement.remove()
						await visiblePage.layoutElement.whenLifecycleReady()
					}
					if !page.persistOnClose {
						page.page = null
						page.options = null
					}
					visiblePage.closeWaiter?.resolve(result)

					if nextVisiblePage {
						const pagesRoot = document.getElementById("pages")
						if pagesRoot.children[pagesRoot.children.length - 1] != nextLayout {
							if pagesRoot.moveBefore != null {
								pagesRoot.moveBefore(nextLayout, null)
							}
							else {
								pagesRoot.append(nextLayout)
							}
						}
					}
				}
				catch (error) {
					visiblePage.closeWaiter?.reject(error)
					throw error
				}
				Url.pageTag = this.activeTag ?? ""
			}
			finally {
				UserInput.enable()
			}
		})
	}

}
