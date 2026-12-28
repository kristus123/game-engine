export default {
	page: {
		persistOnClose: true,
	},
	fields: () => ({
		dragScroll: null,
		scrollPosition: 0,
	}),
	onFirstDomAdd: ({ html, fields }) => {
		fields.dragScroll = MouseDragScroll.horizontal(html.area, scrollPosition => {
			fields.scrollPosition = scrollPosition
			html.sun.style.setProperty("--parallax-offset", `${Math.round(-scrollPosition * 0.1)}px`)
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
	onDomAdd: ({ fields }) => {
		fields.dragScroll.scroll = fields.scrollPosition
	},
	onDomRemove: ({ fields }) => {
		fields.dragScroll.stop()
	},
	methods: {
		openTextPage: async () => {
			const x = await Page.openAndAwaitClose("text-page", "Velkommen til spillet!")
			console.log(x)
		},
		openTextPageAsModal: async () => {
			const x = await Page.openAsModalFixedAndAwaitClose("text-page", { thing: "from hub" })
			console.log(x)
		},
	},
}
