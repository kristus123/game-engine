export class PageUrlHistory {

	static hasOpened = false

	static pageTagForOpen(defaultTag, pages) {
		if this.hasOpened {
			return defaultTag
		}

		const pageTag = this.pageTagFromUrl(defaultTag)
		PageAsserts.getPage(pages, pageTag)
		this.hasOpened = true
		return pageTag
	}

	static pageTagFromUrl(defaultTag) {
		const url = new URL(window.location.href)
		const path = url.pathname == "/index.html" ? "" : decodeURIComponent(url.pathname).replace(/^\/+|\/+$/g, "")
		return path || defaultTag
	}

}
