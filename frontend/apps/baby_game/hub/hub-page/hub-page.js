export default {
	page: {
		persistOnClose: true,
		onOpen: ({ html, oldHtml }) => {
			html.dragScroll.scroll = html.scrollPosition
		},
		onClose: ({ html, newHtml }) => {
			html.dragScroll.stop()
		},
	},
	onFirstDomAdd: ({ html }) => {
		html.scrollPosition = 0
		html.dragScroll = MouseDragScroll.horizontal(html.area, scrollLeft => {
			html.scrollPosition = scrollLeft
			html.sun.style.setProperty("--parallax-offset", `${Math.round(-scrollLeft * 0.1)}px`)
		})

		for const folder of Object.keys(Folders.mini_games) {
			html.list.add(H.create("hub-card", {
				data: {
					name: folder,
					page: folder,
				},
			}))
		}
	},
	methods: {
		openTextPage: async () => {
			const x = await Page.openAndAwaitClose("text-page", "Velkommen til spillet!")
			console.log(x)
		},
		openTextPageAsModal: async () => {
			const x = await Page.openAsDivFixedAndAwaitClose("text-page", { thing: "from hub" })
			console.log(x)
		},
		openOverlay: () => Overlay.openTopLeft("hello-overlay", "Hello from the hub"),
	},
}
