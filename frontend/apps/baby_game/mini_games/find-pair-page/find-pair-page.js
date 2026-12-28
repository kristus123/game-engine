export default {
	page: {
		persistOnClose: false,
		layout: "mini-game-layout",
	},
	onDomAdd: async ({ html, args }) => {
		const asyncLock = AsyncLock()

		for (const info of [
			SamiCards.reindeer,
			// SamiCards.mouse,
			// SamiCards.fish,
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
								console.log("success")

								html.cards.forEach(c => {
									c.data.clicked = "false"
									c.data.found = "false"
								})

								await Promise.all([
									SamiCards.veryGood.forcePlay(),
									PromiseQueue(html.cards.map(c => c.playAndPersist("fadeOut"))).start(),
								])

								await Page.open("test-page")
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
