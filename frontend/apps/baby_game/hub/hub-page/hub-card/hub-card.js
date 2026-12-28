export default {
	onFirstDomAdd: async ({ html }) => {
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
			Mix.master.playIfNothingIsQueued(Random.choice(Ableton.voices.norwegian.hello))
		})

		html.button.onClick(async () => {
			await Promise.all([
				Mix.master.forcePlay(Random.choice(Ableton.voices.norwegian.hello)),
				html.play("jump"),
			])
			PlayMiniGame.start(html.data.page)
		})

	},
}
