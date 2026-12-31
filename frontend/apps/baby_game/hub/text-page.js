export default {
	page: {
		persistOnClose: false,
		onOpen: ({ html }) => {
			const args = html.args
			html.p.textContent = args == null
				? ""
				: typeof args == "string" ? args : JSON.stringify(args)
		},
		onClose: ({ html }) => html.play("fadeOut"),
	},
}
