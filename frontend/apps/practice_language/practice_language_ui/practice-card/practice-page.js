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
	page: {
		persistOnClose: true,
		onOpen: async ({ html }) => {
			await Screen.keepAwake()
			html.stopWatch ??= StopWatch().start()
			html.practiceTimer = setInterval(() => {
				html.time.content = html.stopWatch.mmss
			}, 950)

			html.previousGamepadActions = {
				left: GamepadController.left,
				right: GamepadController.right,
				triangle: GamepadController.triangle,
				cross: GamepadController.cross,
			}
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
			html.gamepadLoop = MainLoop.add(() => {
				GamepadController.update()
			})
		},
		onClose: async ({ html }) => {
			clearInterval(html.practiceTimer)
			html.gamepadLoop?.stop()
			for const [button, action] of Object.entries(html.previousGamepadActions) {
				GamepadController[button] = action
			}
			await Screen.allowSleep()
		},
	},
	state: async (html, setState) => {
		html.card = null
		html.cardDb = null
		html.setState = setState
		html.cardDb = await CardDb()
		return await loadNewCard(html)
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
