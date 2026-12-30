function showWords(html, words) {
	html.words = words
	html.list.removeChildren()

	for const word of words.shuffle() {
		const card = `
			<div data-number="${word.text.number}" draggable class="math-number-card bgWhite">
				<p center class="textWhite">${word.text.number}</p>
			</div>
		`.toHtml()

		card.onMouseDown(() => word.play())
		html.list.add(card)
	}
}

async function finishChallenge(html) {
	html.complete = true
	html.status.content = "Good work. They are in order!"
	await Promise.all([
		PlayRandomSuccessAnimation(html.status),
		Mix.master.play(Ableton.voices.norwegian.veryGood),
	])
	if html.isConnected {
		await Page.close({ won: true })
	}
}

export default {
	page: {
		persistOnClose: false,
		layout: "mini-game-layout",
	},
	onFirstDomAdd: ({ html }) => {
		html.list.sortableChildMoved = async () => {
			if html.complete {
				return
			}

			const numberOrder = html.list.map(card => To.integer(card.data.number))
			if !numberOrder.isAscending() {
				html.status.content = "Try again, from smallest to biggest."
				return
			}

			await finishChallenge(html)
		}
	},
	onDomAdd: ({ html, args }) => {
		html.complete = false
		html.status.content = "Tap a tile to hear its number."
		showWords(html, args ?? SamiAnki.getNumberWordsToPractice(5))
	},
	onDomRemove: () => Mix.fx.clearQueue().stop(),
}
