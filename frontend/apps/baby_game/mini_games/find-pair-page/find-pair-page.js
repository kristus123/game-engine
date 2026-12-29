export default {
	page: {
		persistOnClose: false,
		layout: "mini-game-layout",
	},
	onDomAdd: async ({ html, args }) => {
		const asyncLock = AsyncLock()

		for const word of args {
			Iterate(2, () => {
				html.cards.add(H.create("flip-card", {
					slots: {
						front: "?",
						back: word.name,
						src: word.src,
					},
					data: {
						name: word.name,
						clicked: "false",
						found: "false",
					},
					onClick: async e => {
						if e.data.clicked == "true" || e.data.found == "true" || asyncLock.locked {
							return
						}

						e.data.clicked = "true"
						word.forcePlay()

						const clickedCards = html.cards.filter(c => c.data.clicked == "true")
						if clickedCards.length < 2 {
							return
						}

						await asyncLock.run(async () => {
							if clickedCards.every(c => c.data.name == e.data.name) {
								clickedCards.forEach(c => c.data.found = "true")
								SamiDictionary.blue.forcePlay()
							}
							else {
								for const c of clickedCards {
									await c.waitForAnimationEnd()
								}
							}

							clickedCards.forEach(c => c.data.clicked = "false")

							if html.cards.every(c => c.data.found == "true") {
								for const word of args {
									SamiAnki.markWordPracticed("find-pair-page", word, 5)
								}

								await Promise.all([
									SamiDictionary.veryGood.forcePlay(),
									PromiseQueue(html.cards.map(c => c.playAndPersist("fadeOut"))).start(),
								])

								await Page.close({
									won: true,
									xpGained: args.length,
								})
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
