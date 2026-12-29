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
			layoutElement: o.persistOnClose && o.layout ? Layout.init(o.layout) : null,
			onOpen: o.onOpen ?? null,
			onClose: o.onClose ?? null,
		}
	}

	static async open(tag, args=null) { // allow-null
		return this._openPage(tag, args)
	}

	static go(tag, args=null) { // allow-null
		return this.open(tag, args)
	}

	static async openAndAwaitClose(tag, args=null) { // allow-null
		PageAsserts.getPage(this.pages, tag)
		Assert.false(this.visiblePages.some(visiblePage => visiblePage.tag == tag), "page is already visible")

		const previousPageTag = Url.pageTag
		const oldHtml = this.visiblePages.empty ? null : this.active.page
		const suspendedPages = await this.navigation.add(async () => {
			UserInput.disable()
			try {
				return await this._suspendVisiblePages()
			}
			finally {
				UserInput.enable()
			}
		})
		const closeWaiter = this._createCloseWaiter()
		let closeResult = null

		try {
			await this._openPage(tag, args, closeWaiter, oldHtml)
			closeResult = await closeWaiter.promise
		}
		catch (error) {
			await this._finishAwaitedOpen(suspendedPages, this.visiblePages.empty, previousPageTag)
			throw error
		}

		await this._finishAwaitedOpen(suspendedPages, closeResult.closeReason == "close", previousPageTag)
		return closeResult.result
	}

	static _createCloseWaiter() {
		let resolve
		let reject
		const promise = new Promise((resolvePromise, rejectPromise) => {
			resolve = (result, closeReason) => resolvePromise({ result, closeReason })
			reject = rejectPromise
		})
		promise.catch(() => {})
		return { promise, resolve, reject }
	}

	static async _suspendVisiblePages() {
		const suspendedPages = this.visiblePages.map(visiblePage => {
			const page = this.pages[visiblePage.tag]
			return {
				visiblePage,
				page,
				element: page.page,
				options: page.options,
				layoutElement: page.layoutElement,
				args: page.page.args,
				openArgs: page.page.openArgs,
			}
		})
		const layouts = new Set()

		for let index = suspendedPages.length - 1; index >= 0; index-- {
			const suspendedPage = suspendedPages[index]
			const { visiblePage, element } = suspendedPage
			const newHtml = index == 0 ? null : suspendedPages[index - 1].element
			await suspendedPage.page.onClose?.({ html: element, newHtml })
			if visiblePage.isOverlay {
				await visiblePage.overlay.remove()
			}
			else {
				await element.remove()
				if suspendedPage.layoutElement {
					layouts.add(suspendedPage.layoutElement)
				}
			}
			await element.whenLifecycleReady()
		}

		for const layoutElement of layouts {
			if layoutElement.isConnected {
				await layoutElement.remove()
				await layoutElement.whenLifecycleReady()
			}
		}

		this.visiblePages.length = 0
		return suspendedPages
	}

	static async _finishAwaitedOpen(suspendedPages, shouldRestore, previousPageTag) {
		return this.navigation.add(async () => {
			UserInput.disable()
			try {
				if shouldRestore && this.visiblePages.empty {
					await this._restoreVisiblePages(suspendedPages)
					Url.pageTag = previousPageTag
				}
				else {
					await this._discardSuspendedPages(suspendedPages)
				}
			}
			finally {
				UserInput.enable()
			}
		})
	}

	static async _restoreVisiblePages(suspendedPages) {
		let oldHtml = null
		for const suspendedPage of suspendedPages {
			const { visiblePage, page, element, options, layoutElement } = suspendedPage
			page.page = element
			page.options = options
			page.layoutElement = layoutElement
			element.args = suspendedPage.args
			element.openArgs = suspendedPage.openArgs

			if visiblePage.isOverlay {
				Dom.add(visiblePage.overlay)
			}
			else if page.layoutElement {
				if !page.layoutElement.isConnected {
					Dom.add(page.layoutElement)
				}
				await page.layoutElement.whenReady()
				Layout.attach(page.layout, page.page)
				await page.layoutElement.whenLifecycleReady()
			}
			else {
				Dom.add(page.page)
			}
			await page.page.whenReady()
			await page.page.whenLifecycleReady()
			await page.onOpen?.({ html: page.page, oldHtml })
			this.visiblePages.push(visiblePage)
			oldHtml = page.page
		}
	}

	static async _discardSuspendedPages(suspendedPages) {
		for const suspendedPage of [...suspendedPages].reverse() {
			const { visiblePage, page, element, options } = suspendedPage
			visiblePage.closeWaiter?.resolve(undefined, "switch")
			const isVisible = this.visiblePages.some(currentPage =>
				currentPage.tag == visiblePage.tag && this.pages[currentPage.tag].page == element
			)
			if isVisible {
				continue
			}

			await options.onToggle?.("close")
			if !page.persistOnClose && page.page == element {
				page.page = null
				page.layoutElement = null
				page.options = null
			}
		}
	}

	static async _openPage(pageTag, args=null, closeWaiter=null, oldHtml=null) { // allow-null

		await this.navigation.add(async () => {
			UserInput.disable()
			try {
				const page = PageAsserts.getPage(this.pages, pageTag)
				oldHtml ??= this.visiblePages.empty ? null : this.active.page
				const layoutElement = page.layout ? Layout.init(page.layout) : null
				const pageElement = page.persistOnClose ? page.page : H.create(pageTag)

				// Close overlays and the active page before switching.
				while (this.visiblePages.notEmpty) {
					await this._close(undefined, "switch", layoutElement, this.visiblePages.length == 1 ? pageElement : null)
				}

				await Layout.removeOtherLayouts(layoutElement)

				// Mount the page, then wait for its setup and lifecycle hooks.
				if !page.persistOnClose {
					page.page = pageElement
					page.layoutElement = layoutElement
				}
				page.page.args = args
				page.page.openArgs = args

				if page.layoutElement {
					if !page.layoutElement.isConnected {
						Dom.add(page.layoutElement)
					}
					await page.layoutElement.whenReady()
					Layout.attach(page.layout, page.page)
					await page.layoutElement.whenLifecycleReady()
				}
				else {
					Dom.add(page.page)
				}

				page.options = await page.page.whenReady()
				this.visiblePages.push({ tag: pageTag, isOverlay: false, layoutElement: page.layoutElement, closeWaiter })
				await page.page.whenLifecycleReady()
				Url.pageTag = pageTag
				await page.onOpen?.({ html: page.page, oldHtml })
				await page.options.onToggle?.("open", args)
			}
			finally {
				UserInput.enable()
			}
		})
	}

	static async openAsDivFixedAndAwaitClose(tag, args=null) { // allow-null
		const closeWaiter = this._createCloseWaiter()
		await this._openAsDivFixed(tag, args, closeWaiter)
		return (await closeWaiter.promise).result
	}

	static async openAsDivFixed(tag, args=null) { // allow-null
		return this._openAsDivFixed(tag, args)
	}

	static async _openAsDivFixed(tag, args=null, closeWaiter=null) { // allow-null
		return this.navigation.add(async () => {
			UserInput.disable()
			try {
				const page = PageAsserts.getPage(this.pages, tag)
				Assert.false(this.visiblePages.some(visiblePage => visiblePage.tag == tag), "page is already visible")
				Assert.false(page.layoutElement != null || page.layout != null, "pages with a shared layout cannot open as custom overlays")
				const oldHtml = this.visiblePages.empty ? null : this.active.page

				if !page.persistOnClose {
					page.page = H.create(tag)
				}
				page.page.args = args
				page.page.openArgs = args

				const overlay = document.createElement("div-fixed")
				overlay.append(page.page)
				const layoutElement = this.visiblePages.empty ? null : this.visiblePages.last.layoutElement
				this.visiblePages.push({ tag, isOverlay: true, overlay, layoutElement, closeWaiter })

				try {
					Dom.add(overlay)
					page.options = await page.page.whenReady()
					await page.page.whenLifecycleReady()
					await page.onOpen?.({ html: page.page, oldHtml })
					await page.options.onToggle?.("open", args)
				}
				catch (error) {
					await TryOrNull(async () => await page.page.remove())
					await TryOrNull(async () => await page.page.whenLifecycleReady())
					overlay.remove()
					this.visiblePages.pop()
					if !page.persistOnClose {
						page.page = null
						page.options = null
					}
					closeWaiter?.reject(error)
					throw error
				}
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
				await this._close(result, "close")
				Url.pageTag = this.activeTag ?? ""
			}
			finally {
				UserInput.enable()
			}
		})
	}

	static async _close(result=undefined, closeReason="switch", keepLayoutElement=null, incomingPage=null) { // allow-null
		Assert.false(this.visiblePages.empty, "no page is active")

		const visiblePage = this.visiblePages.last

		const page = this.pages[visiblePage.tag]
		const nextVisiblePage = this.visiblePages.length < 2 ? null : this.visiblePages[this.visiblePages.length - 2]
		const newHtml = nextVisiblePage == null ? incomingPage : this.pages[nextVisiblePage.tag].page

		try {
			await page.onClose?.({ html: page.page, newHtml })
			await page.options.onToggle?.("close", result)
			await page.page.remove()
			await page.page.whenLifecycleReady()

			if visiblePage.isOverlay {
				await visiblePage.overlay.remove()
			}
			if page.layoutElement && page.layoutElement != keepLayoutElement {
				await page.layoutElement.remove()
				await page.layoutElement.whenLifecycleReady()
			}
			if !page.persistOnClose {
				page.page = null
				page.layoutElement = null
				page.options = null
			}
			this.visiblePages.pop()
			visiblePage.closeWaiter?.resolve(result, closeReason)
		}
		catch (error) {
			visiblePage.closeWaiter?.reject(error)
			throw error
		}
	}

}
