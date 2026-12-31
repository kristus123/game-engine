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
	await Mix.master.play(Ableton.voiceLines.norwegian.veryGood)
	if html.isConnected {
		await Page.close({ won: true })
	}
}

function startGame(html) {
	html.complete = false
	showWords(html, SamiAnki.getNumberWordsToPractice(5))
}

export default {
	page: {
		persistOnClose: false,
		layout: "mini-game-layout",
		onOpen: async ({html, layout}) => {
			startGame(html)
			await Promise.all([
				layout.play("pageEnterRight"),
				html.play("pageEnterRight"),
			])
		},
		onClose: () => Mix.fx.forceStop(),
	},
	onFirstDomAdd: ({ html }) => {
		html.list.sortableChildMoved = async () => {
			if html.complete {
				return
			}

			const numberOrder = html.list.map(card => To.integer(card.data.number))
			if !numberOrder.isAscending() {
				return
			}

			await finishChallenge(html)
		}
	},
}
