export default {
	page: {
		persistOnClose: false,
		onOpen: ({ html }) => {
			html.wordCount.content = html.args.wordCount

			Mix.master.play(Ableton.voiceLines.norwegian.veryGood)
		},
		onClose: () => Mix.master.forceStop(),
	},
	methods: {
		closePage: async (html) => {
			await Promise.all(html.walk(c => c.playAndPersist("fadeOut")))
			await Page.close()
		},
	},
}
