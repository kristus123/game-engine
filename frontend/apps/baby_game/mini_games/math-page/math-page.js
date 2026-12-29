function newChallenge(html) {

	html.list.removeChildren()

	const challenge = [
		SamiDictionary.one,
		SamiDictionary.two,
		SamiDictionary.three,
		// SamiDictionary.four,
		// SamiDictionary.five,
		// SamiDictionary.six,
		// SamiDictionary.seven,
		// SamiDictionary.eight,
		// SamiDictionary.nine,
		// SamiDictionary.ten,
	]

	const queue = Queue()

	for const samiCard of challenge.shuffle() {
		const card = `
			<div data-number="${samiCard.text.number}" draggable class="math-number-card bgWhite">
				<p center class="textWhite">${samiCard.text.norwegian}</p>
			</div>
		`.toHtml()

		card.samiCard = samiCard

		card.onMouseDown(() => {
			samiCard.play()
		})

		card.invisible()
		html.list.add(card)

		queue.addAndStart(next => {
			card.visible()
			card.play("moveIn", { onEnd: next })
			samiCard.play()
		})
	}
}

export default {
	page: {
		persistOnClose: false,
		layout: "mini-game-layout",
	},
	onFirstDomAdd: async ({ html }) => {
		html.list.sortableChildMoved = async () => {
			if html.list.map(card => To.integer(card.data.number)).isAscending() {

				await Promise.all([
					...html.list.children.map((card, index) => card.play("jump", {
						variables: { delay: `${index * 100}ms` },
					})),
					Mix.master.play(Ableton.voices.norwegian.veryGood),
				])

				const queue = Queue()

				html.list.children.forEach((card, index) => {
					queue.add(async next => {
						await Promise.all([
							card.play("jump"),
							card.samiCard.play(),
						])

						await card.play("moveOut", {
							onHalf: next,
							onEnd: () => card.invisible(),
						})
					})
				})

				queue.start().onEnd(() => {
					newChallenge(html)
				})

			}
		}

		newChallenge(html)
	},
}
