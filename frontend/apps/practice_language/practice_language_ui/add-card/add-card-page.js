export default {
	page: {
		persistOnClose: true,
	},
	onFirstDomAdd: async ({ html }) => {
		html.cardDb = null
		html.direction = null
		html.frontSound = null
		html.backSound = null
		html.cardDb = await CardDb()
		Mic.deviceId = "default"
		console.log(await Mic.all())
	},
	methods: {
		save: async (html) => {
			console.log("caling save")
			await html.cardDb.save({ frontSound: html.frontSound, backSound: html.backSound })
			html.playFront.disable()
			html.playBack.disable()
			html.save.disable()

			html.frontSound = null
			html.backSound = null
		},
		recordFront: (html) => {
			html.direction = "front"
			Mic.startRecording(() => {
			})
		},
		playFront: (html) => {
			console.log("playing front")
			Sound.playBlob(html.frontSound)
		},
		recordBack: (html) => {
			html.direction = "back"
			Mic.startRecording(() => {
			})
		},
		playBack: (html) => {
			console.log("playing back")
			Sound.playBlob(html.backSound)
		},
		stopRecording: (html) => {
			Mic.stopRecording(blob => {
				if html.direction == "front" {
					html.frontSound = blob
					html.playFront.enable()
				}
				else if html.direction == "back" {
					html.backSound = blob
					html.playBack.enable()
				}
				else {
					throw new Error("x")
				}

				Sound.playBlob(blob)

				html.direction = null
				if html.frontSound && html.backSound {
					html.save.enable()
				}
			})
		},
	},
}
