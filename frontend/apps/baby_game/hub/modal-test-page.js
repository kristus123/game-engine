export default {
	page: {
		persistOnClose: false,
		onOpen: ({ html }) => document.addEventListener("keydown", html.onEscape),
		onClose: ({ html }) => document.removeEventListener("keydown", html.onEscape),
	},
	onFirstDomAdd: ({ html }) => {
		html.onEscape = event => {
			if event.key == "Escape" {
				Page.close()
			}
		}
	},
}
