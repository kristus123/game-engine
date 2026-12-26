export default {
	page: {
		persistOnClose: true,
	},
	fields: () => ({
		dragScroll: null,
		x: 0,
	}),
	onFirstDomAdd: ({ html, fields }) => {
		document.addEventListener("pointerdown", () => {
			setTimeout(() => {
				Mix.fx.play(Mp3.sami_chill)
				Mix.fx.gain = 0.5
			}, 100)
		}, { once: true })

		fields.dragScroll = MouseDragScroll.horizontal(html.area, (x) => {
			if html.isConnected {
				fields.x = x
				const parallaxOffset = Math.round(-x * 0.2)
				html.grass.style.setProperty("--infinite-img-parallax-offset", `${parallaxOffset}px`)
				html.sun.style.setProperty("--infinite-img-parallax-offset", `${Math.round(-x * 0.1)}px`)
			}
		})

		for const [name, game] of Frontend.mini_games.all {
			if game == null || typeof game != "object" {
				continue
			}

			const pageFile = Object.keys(game).find(name => name.endsWith("-page.html"))
			html.list.add(H.create("hub-card", {
				data: {
					name: name,
					page: pageFile ? pageFile.replace(".html", "") : "",
				},
				slots: {
					name: name,
					title: `gameTitle_${name}`,
				},
			}))
		}
	},
	onDomAdd: ({ fields }) => {
		fields.dragScroll.scroll = fields.x
	},
	onDomRemove: ({ fields }) => {
		fields.dragScroll.stop()
	},
	methods: {
		openModalTest: () => Page.openAsModalFixed("modal-test-page"),
	},
}
