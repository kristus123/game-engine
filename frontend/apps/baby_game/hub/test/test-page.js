export default {
	page: {
		persistOnClose: false,
	},
	onDomAdd: ({ html, args }) => {
		html.newWords.content = args.newWords
		html.xpGained.content = args.xpGained

		Mix.master.play(Ableton.voices.norwegian.veryGood)
	},
	onDomRemove: ({ html }) => {
		Page.go("hub-page")
	},
	methods: {
		closePage: async (html) => {
			await Page.open("hub-page")
			const x = html.walk(async c => {
				await c.playAndPersist("fadeOut")
			})
			await Promise.all(x)
		},
	},
}
