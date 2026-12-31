let game = null

export default {
	page: {
		persistOnClose: false,
		layout: "mini-game-layout",
		onOpen: async ({html, layout}) => {
			await Promise.all([
				layout.play("pageEnterRight"),
				html.play("pageEnterRight"),
			])

			game = PictureAndSoundQuiz()
			html.answers.removeChildren()

			for const choice of game.words {
				const button = H.button(choice.name, async () => {
					if game.answer(choice) {
						await Mix.master.forcePlay(Ableton.voiceLines.norwegian.veryGood)
						await Page.close({ won: true })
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
