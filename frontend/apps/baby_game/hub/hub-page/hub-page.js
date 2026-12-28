export default {
	page: {
		persistOnClose: true,
	},
	fields: () => ({
		dragScroll: null,
		scrollPosition: 0,
	}),
	onFirstDomAdd: ({ html, fields }) => {
		document.addEventListener("pointerdown", () => {
			setTimeout(() => {
				Mix.fx.play(Mp3.sami_chill)
				Mix.fx.gain = 1.0
			}, 100)
		}, { once: true })

		fields.dragScroll = MouseDragScroll.horizontal(html.area, scrollPosition => {
			fields.scrollPosition = scrollPosition
			html.sun.style.setProperty("--parallax-offset", `${Math.round(-scrollPosition * 0.1)}px`)
		})

		console.log(Folders.mini_games)
		for const folder of Object.keys(Folders.mini_games) {
			html.list.add(H.create("hub-card", {
				data: {
					name: folder,
					page: folder,
				},
			}))
		}

		setTimeout(async () => {
			await Page.openAndAwaitClose("text-page", "Velkommen til spillet!")
		})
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
