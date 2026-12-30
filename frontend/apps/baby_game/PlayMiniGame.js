export class PlayMiniGame {
	static async start(name) {
		const amount = name == "picture-and-sound-quiz-page" ? 3 : 5
		const words = name.startsWith("math-")
			? SamiAnki.getNumberWordsToPractice(amount)
			: SamiAnki.getWordsToPractice(amount)
		const result = await Page.openAndAwaitClose(name, words)
		if result == null || !result.won {
			return
		}

		await Page.openAndAwaitClose("mini-game-success-page", {
			wordCount: words.length,
		})
	}
}
