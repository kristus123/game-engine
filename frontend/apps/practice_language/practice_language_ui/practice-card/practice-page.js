async function loadNewCard(html) {
	html.setState("loading")
	html.card = await html.cardDb.cardToPractice()

	if html.card {
		Sound.playBlob(html.card.practiceSide().sound)
		return html.setState("hasCard")
	}
	else {
		return html.setState("noMoreCards")
	}
}

const component = {
	page: { persistOnClose: true },
	state: async (html, setState) => {
		html.card = null
		html.cardDb = null
		html.setState = setState
		html.cardDb = await CardDb()
		return await loadNewCard(html)
	},
	onFirstDomAdd: ({ html }) => {
		Screen.keepAwake()

		const stopWatch = StopWatch().start()
		setInterval(() => {
			html.time.content = stopWatch.mmss
		}, 950)

		GamepadController.left = () => {
			component.methods.easy(html)
		}
		GamepadController.right = () => {
			component.methods.hard(html)
		}
		GamepadController.triangle = () => {
			component.methods.playFront(html)
		}
		GamepadController.cross = () => {
			component.methods.playBack(html)
		}
		FrameLoop(() => {
			GamepadController.update()
		})
	},
	methods: {
		playFront: async (html) => {
			Sound.playBlob(html.card.practiceSide().sound)
		},
		playBack: async (html) => {
			Sound.playBlob(html.card.otherSide().sound)
		},
		easy: async (html) => {
			await html.card.markEasy()
			await html.cardDb.update(html.card)
			await loadNewCard(html)
		},
		hard: async (html) => {
			await html.card.markHard()
			await html.cardDb.update(html.card)
			await loadNewCard(html)
		},
		practiceMore: async (html) => {
			await html.cardDb.resetAllDueDates()
			await loadNewCard(html)
		},
		deleteCard: async (html) => {
			await html.cardDb.delete(html.card)
			await loadNewCard(html)
		},
	},
}

export default component
