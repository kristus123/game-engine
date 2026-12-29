export class PlayMiniGame {
	static async start(name) {

		const words = SamiAnki.getWordsToPractice(name)
		const result = await Page.openAndAwaitClose(name, words)
		if result == null {
			return
		}

		const r = Assert.fieldsPresent(result, [
			"won",
			"xpGained",
		])

		if r.won {
			await Page.openAndAwaitClose("test-page", {
				xpGained: r.xpGained,
				newWords: words.length,
			})
		}
		else {
			Page.open("hub-page")
		}
	}
}
