export class Url {

	static get pageTag() {
		return decodeURIComponent(window.location.pathname).replace(/^\/+|\/+$/g, "")
	}

	static set pageTag(tag) {
		const url = new URL(window.location.href)
		url.pathname = tag ? `/${tag}` : "/"

		if url.href != window.location.href {
			window.history.replaceState(window.history.state, "", url.href)
		}
	}

}
