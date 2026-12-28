export class PlayMiniGame {
	static async start(name) {

		const words = SamiCards.wordsToPractice
		const r = Assert.fieldsPresent(await Page.openAndAwaitClose(name, words), [
			"won",
			"xpGained",
		])

		if r.won {
			Player.updateStats(r.xpGained)
			await Page.openAndAwaitClose("test-page", {
				xpGained: r.xpGained,
				newWords: 5,
			})
		}

		Page.open("hub-page")
	}
}
