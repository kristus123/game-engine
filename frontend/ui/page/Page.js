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

	static init(tag, o) {
		PageAsserts.init(tag, o, this.pages)

		this.pages[tag] = {
			page: o.persistOnClose ? H.create(tag) : null,
			persistOnClose: o.persistOnClose,
			layout: o.layout ?? null,
			onOpen: o.onOpen ?? null,
			onClose: o.onClose ?? null,
			options: null,
		}
	}

	static async open(tag, args=null) { // allow-null
		return this._openPage(tag, args)
	}

	static go(tag, args=null) { // allow-null
		return this.open(tag, args)
	}

	static async openAndAwaitClose(tag, args=null) { // allow-null
		const closeWaiter = this._createCloseWaiter()
		await this._openPage(tag, args, closeWaiter)
		return (await closeWaiter.promise).result
	}

	static _createCloseWaiter() {
		let resolve
		let reject
		const promise = new Promise((resolvePromise, rejectPromise) => {
			resolve = result => resolvePromise({ result })
			reject = rejectPromise
		})
		promise.catch(() => {})
		return { promise, resolve, reject }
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
				page = PageAsserts.getPage(this.pages, tag)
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
				await layoutElement.whenReady()
				Layout.attach(page.layout, layer)
				await layoutElement.whenLifecycleReady()

				page.options = await pageElement.whenReady()
				visiblePage = { tag, layer, layoutElement, closeWaiter }
				this.visiblePages.push(visiblePage)
				this._updateStackingOrder()

				await pageElement.whenLifecycleReady()
				Url.pageTag = tag
				await Promise.all([
					oldPage?.onClose?.({ html: oldHtml, newHtml: pageElement, layout: oldLayout }),
					page.onOpen?.({ html: pageElement, oldHtml, layout: layoutElement }),
					oldPage?.options.onToggle?.("close"),
					page.options.onToggle?.("open", args),
					PageTransition.open(oldHtml, pageElement, oldLayout, layoutElement),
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
				this._updateStackingOrder()
				Url.pageTag = previousUrl
				closeWaiter?.reject(error)
				throw error
			}
			finally {
				UserInput.enable()
			}
		})
	}

	static _updateStackingOrder() {
		for let index = 0; index < this.visiblePages.length; index++ {
			const visiblePage = this.visiblePages[index]
			visiblePage.layer.style.zIndex = index + 1
			visiblePage.layoutElement.style.zIndex = index + 1
		}
	}

	static async close(result=undefined) { // allow-null
		return this.navigation.add(async () => {
			UserInput.disable()
			try {
				await this._close(result)
				Url.pageTag = this.activeTag ?? ""
			}
			finally {
				UserInput.enable()
			}
		})
	}

	static async _close(result=undefined) { // allow-null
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
			this._updateStackingOrder()
		}
		catch (error) {
			visiblePage.closeWaiter?.reject(error)
			throw error
		}
	}

}
