let game = null

export default {
	page: {
		persistOnClose: false,
		layout: "mini-game-layout",
		onOpen: ({ html }) => {
			game = PictureAndSoundQuiz()
			html.answers.removeChildren()

			for const choice of game.words {
				const button = H.button(choice.name, async () => {
					if game.answer(choice) {
						await Mix.master.forcePlay(Ableton.voices.norwegian.veryGood)
						await Page.close({ won: true })
					}
					else {
						Mix.master.forcePlay(Random.choice(Ableton.voices.norwegian.UhOh))
					}
				})
				button.onHover(() => {
					choice.forcePlay()
				})
				html.answers.append(button)
			}
		},
		onClose: () => {
			game = null
			Mix.fx.forceStop()
			Mix.master.forceStop()
		},
	},
	methods: {
		playPrompt: () => {
			if game {
				game.question.forcePlay()
			}
		},
	},
}
