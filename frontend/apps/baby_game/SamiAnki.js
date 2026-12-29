const wordsPerPractice = 5

export class SamiAnki {
	static scores = LocalValue("samiAnkiScores", "{}")

	static getWordsToPractice(miniGameName) {
		Assert.string(miniGameName)

		const scores = JSON.parse(this.scores.value)[miniGameName] ?? {}
		return Object.values(SamiDictionary)
			.shuffle()
			.sort((a, b) => (scores[a.name] ?? 0) - (scores[b.name] ?? 0))
			.slice(0, wordsPerPractice)
	}

	static markWordPracticed(miniGameName, word, score) {
		Assert.string(miniGameName)
		Assert.numberBetween(score, 1, 100)

		const wordName = typeof word == "string" ? word : Assert.string(word.name)
		Assert.value(SamiDictionary[wordName])

		const scores = JSON.parse(this.scores.value)
		scores[miniGameName] ??= {}
		scores[miniGameName][wordName] = score
		this.scores.value = JSON.stringify(scores)
	}
}
