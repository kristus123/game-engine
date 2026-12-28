export class PlayMiniGame {
	static async start(name) {
		const x = await Page.openAndAwaitClose(name, words)
		Assert.fieldsPresent(x, "won", "xpGained")

		Player.updateStats(x.xpGained)

		if x.won {
			await Page.openAndAwaitClose("test-page", {
				xpGained: x.xpGained, 
				newWords: 5,
			})
		}

		Page.open("hub-page")
	}
}
