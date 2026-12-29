export default {
	onFirstDomAdd: ({ html, args }) => {
		html.message.textContent = args
	},
}
