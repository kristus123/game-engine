function showQuestion(html) {
	html.answered = false
	html.roundLabel.content = "Word " + (html.roundIndex + 1) + " / " + html.questions.length
	html.feedback.content = "Listen to the word, then choose it."
	html.answers.removeChildren()

	for const choice of html.questions.shuffle() {
		const button = H.button(choice.name, () => checkAnswer(html, choice))
		button.onHover(() => choice.forcePlay())
		html.answers.append(button)
	}
}

async function checkAnswer(html, choice) {
	if html.answered || !html.isConnected {
		return
	}

	const question = html.questions[html.roundIndex]
	if choice.name != question.name {
		html.feedback.content = "Not that one. Listen again and try once more."
		Mix.master.play(Random.choice(Ableton.voices.norwegian.UhOh))
		return
	}

	html.answered = true
	html.feedback.content = "That's right!"
	await Promise.all([
		PlayRandomSuccessAnimation(html.feedback),
		Mix.master.play(Ableton.voices.norwegian.veryGood),
	])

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
	onDomAdd: ({ html, args }) => {
		html.questions = (args ?? SamiAnki.getWordsToPractice(3)).shuffle()
		html.roundIndex = 0
		showQuestion(html)
	},
	onDomRemove: () => {
		Mix.fx.clearQueue().stop()
		Mix.master.clearQueue().stop()
	},
	methods: {
		playPrompt: html => {
			const question = html.questions?.[html.roundIndex]
			if question {
				question.forcePlay()
			}
		},
	},
}
