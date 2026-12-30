function showQuestion(html) {
	const question = html.questions[html.roundIndex]
	html.answered = false
	html.question.content = question.first + " + " + question.second + " = ?"
	html.answers.removeChildren()

	for const answer of [question.answer - 1, question.answer, question.answer + 1].shuffle() {
		html.answers.append(H.button(To.string(answer), () => checkAnswer(html, answer)))
	}
}

async function checkAnswer(html, answer) {
	if html.answered || !html.isConnected {
		return
	}

	const question = html.questions[html.roundIndex]
	if answer != question.answer {
		Mix.master.playIfNothingIsQueued(Random.choice(Ableton.voices.norwegian.UhOh))
		return
	}

	html.answered = true
	await Mix.master.play(Ableton.voices.norwegian.veryGood)

	if !html.isConnected {
		return
	}

	html.roundIndex += 1
	if html.roundIndex < html.questions.length {
		showQuestion(html)
		return
	}

	await Page.close({ won: true })
}

export default {
	page: {
		persistOnClose: false,
		layout: "mini-game-layout",
	},
	onDomAdd: ({ html }) => {
		const words = SamiAnki.getNumberWordsToPractice(5)
		html.questions = words.map(word => {
			const first = word.text.number
			const second = Random.integerBetween(1, 10)
			return {
				word,
				first,
				second,
				answer: first + second,
			}
		}).shuffle()
		html.roundIndex = 0
		showQuestion(html)
	},
	onDomRemove: () => Mix.master.forceStop(),
}
