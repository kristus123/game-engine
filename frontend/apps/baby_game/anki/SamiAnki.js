export const SamiAnki = await (async () => {
	return {
		getWordsToPractice(amount, filter = () => true) {
			Assert.integer(amount)
			Assert.numberBetween(amount, 1, Number.MAX_SAFE_INTEGER)

			return SamiDictionary.values
				.filter(word => word != null && word.name != null && word.text != null)
				.filter(filter)
				.shuffle()
				.cap(amount)
		},
		getNumberWordsToPractice(amount) {
			return SamiAnki.getWordsToPractice(amount, word => {
				const number = word.text.number
				return A.numberish(number) && Number(number) > 0
			})
		},
	}
})()
