let quiz = null

export default {
	page: {
		persistOnClose: false,
		layout: "mini-game-layout",
	},

	onFirstDomAdd: async ({ html }) => {
		quiz = {
			text: "Can you find the reindeer?",
			choices: {
				reindeer: Ableton.voices.norwegian.reindeer,
				fish: Ableton.voices.norwegian.fish,
				mouse: Ableton.voices.norwegian.mouse,
			},
			answer: "reindeer",
		}

		html.answers.replaceChildren()

		for const [choice, audio] of quiz.choices.all {
			html.answers.append(H.button(choice, async () => {
				if choice == quiz.answer {
					await Promise.all([
						Mix.master.play(Ableton.voices.norwegian.veryGood),
						...html.walk(e => {
							return e.play("flyAway", {
								variables: {
									x: Random.floatBetween(-100, 100) + "vw",
									y: Random.floatBetween(-100, 100) + "vh",
									rotation: Random.floatBetween(-720, 720) + "deg",
									scale: Random.floatBetween(0.2, 1.5),
								},
							})
						}),
					])

				}
				else {
					await Mix.master.play(Random.choice(Ableton.voices.norwegian.UhOh))
				}
			}).onHover(() => {
				Mix.master.play(audio)
			}))
		}
	},
	methods: {
		playPrompt: html => {
			Mix.master.play(quiz.choices[quiz.answer])
		},
	},
}
