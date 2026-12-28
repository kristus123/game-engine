export default {
	page: {
		persistOnClose: false,
	},
	onDomAdd: ({ html, args }) => {
		html.p.textContent = args == null
			? ""
			: typeof args == "string" ? args : JSON.stringify(args)
	},
	onDomRemove: ({ html }) => html.play("fadeOut"),
}
