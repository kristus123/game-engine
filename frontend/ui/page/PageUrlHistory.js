export class PageUrlHistory {

	static hasOpened = false

	static stackForOpen(defaultTag, pages) {
		if this.hasOpened {
			return [{ tag: defaultTag, isOverlay: false }]
		}

		const stack = this.stackFromUrl(defaultTag)

		const tags = new Set()
		for const pageEntry of stack {
			const page = PageAsserts.getPage(pages, pageEntry.tag)
			Assert.false(tags.has(pageEntry.tag), "page is already visible")
			Assert.false(pageEntry.isOverlay && page.layout != null, "pages with a shared layout cannot open as custom overlays")
			tags.add(pageEntry.tag)
		}

		this.hasOpened = true
		return stack
	}

	static stackFromUrl(defaultTag) {
		const url = new URL(window.location.href)
		const path = url.pathname == "/index.html" ? "" : decodeURIComponent(url.pathname).replace(/^\/+|\/+$/g, "")
		return [
			{ tag: path || defaultTag, isOverlay: false },
			...url.searchParams.getAll("modal").map(name => ({ tag: name, isOverlay: true })),
		]
	}

}
