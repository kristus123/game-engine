export default {
	page: {
		persistOnClose: true,
		layout: "pretty-layout",
		onOpen: ({ html }) => {
			html.villageTimer = setTimeout(() => {
				if Page.activeTag == "new-year-page" {
					Page.open("village-page")
				}
			}, 1_000)
		},
		onClose: ({ html }) => clearTimeout(html.villageTimer),
	},
}
