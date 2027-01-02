export async function BabyGame() {

	document.addEventListener("pointerdown", () => {
		setTimeout(() => {
			Mix.backgroundMusic.play(Mp3.sami_chill)
		}, 100)
	}, { once: true })

	await Page.open("hub-page")
}
