export default {
	page: { persistOnClose: false },
	onFirstDomAdd: ({ html }) => {
		html.onEscape = event => {
			if event.key == "Escape" {
				Page.close()
			}
		}
	},
	onDomAdd: ({ html }) => document.addEventListener("keydown", html.onEscape),
	onDomRemove: ({ html }) => document.removeEventListener("keydown", html.onEscape),
}
