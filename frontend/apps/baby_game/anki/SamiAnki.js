let databasePromise = null

function getDatabase() {
	databasePromise ??= Db("samiAnki")
	return databasePromise
}

export class SamiAnki {
	static async getWordsToPractice(amount) {
		Assert.integer(amount)
		Assert.numberBetween(amount, 1, Number.MAX_SAFE_INTEGER)

		const db = await getDatabase()
		const scores = {}
		for const record of await db.all() {
			scores[record.wordName] = Math.min(scores[record.wordName] ?? record.score, record.score)
		}

		return Object.values(SamiDictionary)
			.shuffle()
			.sort((a, b) => (scores[a.name] ?? 0) - (scores[b.name] ?? 0))
			.slice(0, amount)
	}

	static async markWordPracticed(word, score) {
		Assert.numberBetween(score, 1, 100)

		const wordName = typeof word == "string" ? word : Assert.string(word.name)
		Assert.value(SamiDictionary[wordName])

		const db = await getDatabase()
		const records = (await db.all()).filter(record => record.wordName == wordName)
		if records.length == 0 {
			await db.save({ wordName, score })
		}
		else {
			const record = records[0]
			record.score = score
			await db.update(record)
			for const duplicate of records.slice(1) {
				await db.delete(duplicate)
			}
		}
	}
}
