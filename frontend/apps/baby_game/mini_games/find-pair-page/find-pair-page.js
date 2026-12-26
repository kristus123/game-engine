export default {
	page: {
		persistOnClose: false,
		layout: "mini-game-layout",
	},
	onDomAdd: async ({ html }) => {
		const asyncLock = AsyncLock()

		for (const info of [
			SamiCards.reindeer,
			SamiCards.mouse,
			SamiCards.one,
			SamiCards.blue,
			SamiCards.dog,
			SamiCards.fish,
			SamiCards.cat,
			SamiCards.cold,
		]) {
			Iterate(2, () => {
				html.cards.add(H.create("flip-card", {
					slots: {
						front: "?",
						back: info.name,
						src: info.src,
					},
					data: {
						name: info.name,
						clicked: "false",
						found: "false",
					},
					onClick: async e => {
						if e.data.clicked == "true" || e.data.found == "true" || asyncLock.locked {
							return
						}

						e.data.clicked = "true"
						info.forcePlay()

						const clickedCards = html.cards.filter(c => c.data.clicked == "true")
						if clickedCards.length < 2 {
							return
						}

						await asyncLock.run(async () => {
							if clickedCards.every(c => c.data.name == e.data.name) {
								clickedCards.forEach(c => c.data.found = "true")
								SamiCards.blue.forcePlay()
							}
							else {
								for (const c of clickedCards) {
									await c.waitForAnimationEnd()
								}
							}

							clickedCards.forEach(c => c.data.clicked = "false")

							if html.cards.every(c => c.data.found == "true") {
								Mix.fx.clearQueue()
								await SamiCards.veryGood.forcePlay()
								await html.play("moveOut")
								Page.open("find-pair-page")
							}
						})
					}
				}))
			})
		}

		// await html.play("pageEnterRight")
		html.cards.randomizeOrder()
	},
}
