function startGame(html) {
	const words = SamiAnki.getWordsToPractice(5)
	const asyncLock = AsyncLock()
	let complete = false

	html.cards.removeChildren()

	const openCard = async card => {
		if complete || card.data.clicked == "true" || card.data.found == "true" || asyncLock.locked {
			return
		}

		card.data.clicked = "true"
		SamiDictionary[card.data.name].forcePlay()
		const selected = html.cards.filter(other => other.data.clicked == "true")
		if selected.length < 2 {
			return
		}

		await asyncLock.run(async () => {
			const isMatch = selected[0].data.name == selected[1].data.name
			if isMatch {
				selected.forEach(other => other.data.found = "true")
				SamiDictionary.veryGood.forcePlay()
			}

			const animations = selected.map(other => other.waitForAnimationEnd())
			await Promise.all(animations)
			selected.forEach(other => other.data.clicked = "false")
			if !html.isConnected || !isMatch {
				return
			}

			complete = true
			await Promise.all([
				Mix.fx.forcePlay(Ableton.voiceLines.norwegian.veryGood),
				PromiseQueue(html.cards.map(other => other.playAndPersist("fadeOut"))).start(),
			])
			if html.isConnected {
				await Page.close({ won: true })
			}
		})
	}

	for const word of words {
		Iterate(2, () => html.cards.add(H.create("flip-card", {
			slots: {
				front: "?",
				back: word.name,
				src: word.src,
			},
			data: {
				name: word.name,
				clicked: "false",
				found: "false",
			},
			onClick: openCard,
		})))
	}

	html.cards.randomizeOrder()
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
}
