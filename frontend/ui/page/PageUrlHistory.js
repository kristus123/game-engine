export class PageUrlHistory {

	static hasOpened = false

	static stackForOpen(defaultTag, pages) {
		if this.hasOpened {
			return [{ tag: defaultTag, isOverlay: false }]
		}

		const stack = this.stackFromUrl(defaultTag)
		PageAsserts.validateStack(pages, stack)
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
