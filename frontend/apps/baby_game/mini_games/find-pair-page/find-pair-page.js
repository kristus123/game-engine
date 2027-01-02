async function startGame(html) {
	const words = SamiAnki.getWordsToPractice(5)
	const asyncLock = AsyncLock()
	let complete = false
	const spriteReadiness = []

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
		Iterate(2, () => {
			const sprite = ImgSprite.temporary()
			sprite.img.setAttribute("slot", "image")
			spriteReadiness.push(sprite.ready)

			const card = H.create("flip-card", {
				slots: {
					front: "?",
					back: word.name,
				},
				data: {
					name: word.name,
					clicked: "false",
					found: "false",
				},
				onClick: openCard,
			})
			card.append(sprite.img)
			html.cards.add(card)
		})
	}

	html.cards.randomizeOrder()
	await Promise.all(spriteReadiness)
}

export default {
	page: {
		persistOnClose: false,
		layout: "mini-game-layout",
		onOpen: async ({ html }) => {
			await startGame(html)
		},
		onClose: () => {
			Mix.fx.forceStop()
		},
	},
}
