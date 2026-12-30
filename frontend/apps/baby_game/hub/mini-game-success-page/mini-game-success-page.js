export default {
	page: {
		persistOnClose: false,
	},
	onDomAdd: ({ html, args }) => {
		html.wordCount.content = args.wordCount

		Mix.master.play(Ableton.voices.norwegian.veryGood)
	},
	methods: {
		closePage: async (html) => {
			await Promise.all(html.walk(c => c.playAndPersist("fadeOut")))
			await Page.close()
		},
	},
}
