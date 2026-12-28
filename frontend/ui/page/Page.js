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
		}
	}

	static async open(tag) {
		const stack = PageUrlHistory.stackForOpen(tag, this.pages)

		const pageNavigation = this.navigation.add(async () => {
			UserInput.disable()
			try {
				const pageTag = stack[0].tag
				const page = PageAsserts.getPage(this.pages, pageTag)
				const layoutElement = page.layout ? Layout.init(page.layout) : null

				// Close overlays and the active page before switching.
				while (this.visiblePages.notEmpty) {
					await this._close()
				}

				await Layout.removeOtherLayouts(layoutElement)

				// Mount the page, then wait for its setup and lifecycle hooks.
				if !page.persistOnClose {
					page.page = H.create(pageTag)
					page.layoutElement = layoutElement
				}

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
				this.visiblePages.push({ tag: pageTag, isOverlay: false, layoutElement: page.layoutElement })
				await page.page.whenLifecycleReady()
				await page.options.onToggle?.("open")
			}
			finally {
				UserInput.enable()
			}
		})

		const modalNavigations = stack.slice(1).map(page => this.openAsModalFixed(page.tag))
		await Promise.all([pageNavigation, ...modalNavigations])
	}

	static async openAsModalFixed(tag) {
		return this.navigation.add(async () => {
			UserInput.disable()
			try {
				const page = PageAsserts.getPage(this.pages, tag)
				Assert.false(this.visiblePages.some(visiblePage => visiblePage.tag == tag), "page is already visible")
				Assert.false(page.layoutElement != null || page.layout != null, "pages with a shared layout cannot open as custom overlays")

				if !page.persistOnClose {
					page.page = H.create(tag)
				}

				const overlay = document.createElement("overlay-fixed")
				overlay.append(page.page)
				const layoutElement = this.visiblePages.empty ? null : this.visiblePages.last.layoutElement
				this.visiblePages.push({ tag, isOverlay: true, overlay, layoutElement })

				try {
					Dom.add(overlay)
					page.options = await page.page.whenReady()
					await page.page.whenLifecycleReady()
					await page.options.onToggle?.("open")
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
					throw error
				}
			}
			finally {
				UserInput.enable()
			}
		})
	}

	static async close() {
		return this.navigation.add(async () => {
			UserInput.disable()
			try {
				await this._close()
			}
			finally {
				UserInput.enable()
			}
		})
	}

	static async _close() {
		Assert.false(this.visiblePages.empty, "no page is active")

		const visiblePage = this.visiblePages.last

		const page = this.pages[visiblePage.tag]

		await page.options.onToggle?.("close")
		await page.page.remove()
		await page.page.whenLifecycleReady()

		if visiblePage.isOverlay {
			await visiblePage.overlay.remove()
		}
		if page.layoutElement {
			await page.layoutElement.remove()
			await page.layoutElement.whenLifecycleReady()
		}
		if !page.persistOnClose {
			page.page = null
			page.layoutElement = null
			page.options = null
		}
		this.visiblePages.pop()
	}

}
