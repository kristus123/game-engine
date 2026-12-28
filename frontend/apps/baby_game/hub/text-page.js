export default {
	page: { persistOnClose: false },
	onDomAdd: ({ html, args }) => {
		html.argsText.textContent = JSON.stringify({ args, htmlArgs: html.args, openArgs: html.openArgs })
	},
	methods: {
		closeWithResult: () => Page.close({ thing: true }),
	},
}
