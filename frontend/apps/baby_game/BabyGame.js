export async function BabyGame() {

	document.addEventListener("pointerdown", () => {
		setTimeout(() => {
			Mix.fx.play(Mp3.sami_chill)
			Mix.fx.gain = 1.0
		}, 100)
	}, { once: true })

	await Page.go("hub-page")
}
