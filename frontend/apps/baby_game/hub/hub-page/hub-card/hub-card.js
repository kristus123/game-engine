export default {
	onFirstDomAdd: ({ html }) => {
		html.img.src = Random.choice([
			Png.lavvo,
			Png.gakti,
			Png.r2,
			Gif.reindeer,
			Png.reindeer,
		])

		html.h1.content = html.data.name
		html.h2.content = html.data.name
		html.style.top = To.string(Random.integerBetween(-30, 10)) + "%"

		html.button.onHover(() => {
			Mix.master.playIfNothingIsQueued(Random.choice(Ableton.voiceLines.norwegian.hello))
		})

		const asyncLock = AsyncLock()
		async function openGame() {
			await Promise.allSettled([
				Mix.master.forcePlay(Random.choice(Ableton.voiceLines.norwegian.hello)),
				html.play("jump"),
			])
			await Page.openAndAwaitClose(html.data.page)
		}

		const openLock = () => asyncLock.run(openGame)
		html.button.onClick(openLock)
	},
}
