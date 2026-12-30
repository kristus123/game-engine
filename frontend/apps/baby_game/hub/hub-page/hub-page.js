export default {
	page: {
		persistOnClose: true,
		onOpen: ({ html }) => {
			html.dragScroll.scroll = html.scrollPosition
		},
		onClose: ({ html }) => {
			html.dragScroll.stop()
		},
	},
	onFirstDomAdd: ({ html }) => {
		html.scrollPosition = 0
		html.dragScroll = MouseDragScroll.horizontal(html.area, scrollLeft => {
			html.scrollPosition = scrollLeft
			html.sun.style.setProperty("--parallax-offset", `${Math.round(-scrollLeft * 0.1)}px`)
		})

		for const folder of Folders.mini_games.keys {
			const page = folder.endsWith("-page") ? folder : folder.replaceAll("_", "-") + "-page"

			html.list.add(H.create("hub-card", {
				data: {
					name: folder,
					page,
				},
			}))
		}
	},
	methods: {
		openTextPage: async () => {
			const result = await Page.openAndAwaitClose("text-page", "Velkommen til spillet!")
			console.log(result)
		},
		openTextPageAsModal: async () => {
			const result = await Page.openAsDivFixedAndAwaitClose("text-page", { thing: "from hub" })
			console.log(result)
		},
		openOverlay: () => Overlay.openTopLeft("hello-overlay", "Hello from the hub"),
	},
}
