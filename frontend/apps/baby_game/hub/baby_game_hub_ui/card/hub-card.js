export default {
	onFirstDomAdd: async ({ html }) => {
		const pic = Random.choice([
			Png.lavvo,
			Png.gakti,
			Png.r2,
			Gif.reindeer,
			Png.reindeer,
		])

		html.img.src = pic
		const title = html.getId(`gameTitle_${html.data.name}`)
		title.textContent = html.data.name.replaceAll("_", " ")

		if html.data.page != "" {
			html.button.onHover(() => {
				Mix.master.playIfNothingIsQueued(Random.choice(Ableton.projects.voices.norwegian.hello))
			})
			html.button.onClick(async () => {
				await Promise.all([
					Mix.master.playIfNothingIsQueued(Random.choice(Ableton.projects.voices.norwegian.hello)),
					html.play("jump"),
				])
				Page.open(html.data.page)
			})
		}
		else {
			html.button.disabled = true
		}

		const pos = Random.integerBetween(-30, 10)
		html.style.top = To.string(pos) + "%"
	},
}
