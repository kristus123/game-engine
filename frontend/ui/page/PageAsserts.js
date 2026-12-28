export class PageAsserts {

	static registerPage(tag, options, pages) {
		Assert.string(tag)
		Assert.true(tag.endsWith("-page"), `Page component names must end with -page: ${tag}`)

		Assert.object(options)
		Assert.bool(options.persistOnClose)
		options.assertKeyPresent("persistOnClose")

		if Object.hasOwn(options, "layout") {
			Assert.string(options.layout)
		}

		Assert.true(!Object.hasOwn(pages, tag))
	}

	static getPage(pages, tag) {
		Assert.string(tag)
		Assert.true(Object.hasOwn(pages, tag), `Unknown page: ${tag}`)
		return pages[tag]
	}

	static validateStack(pages, stack) {
		const tags = new Set()
		for const page of stack {
			const entry = this.getPage(pages, page.tag)
			Assert.false(tags.has(page.tag), "page is already visible")
			Assert.false(page.isOverlay && entry.layout != null, "pages with a shared layout cannot open as custom overlays")
			tags.add(page.tag)
		}
	}

	static activePage(visiblePages) {
		Assert.false(visiblePages.empty, "no page is active")
		return visiblePages.last
	}

	static activeTag(tag) {
		Assert.value(tag)
		return tag
	}

	static overlayPage(pages, visiblePages, tag) {
		const entry = this.getPage(pages, tag)
		Assert.false(visiblePages.some(visiblePage => visiblePage.tag == tag), "page is already visible")
		Assert.false(entry.layoutElement != null || entry.layout != null, "pages with a shared layout cannot open as custom overlays")
		return entry
	}

}
