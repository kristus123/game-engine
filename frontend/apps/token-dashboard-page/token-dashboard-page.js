export default {
	page: {
		persistOnClose: true,
	},
	onFirstDomAdd: ({ html }) => {
		OtherUsers.onChange(() => {
			html.selectToken.clear()

			for const userId of [Token.userId, ...OtherUsers.userIds] {
				html.selectToken.append(H.option(userId, userId.first(8)))
			}

			html.selectToken.onChange(userId => {
				console.log("now showing " + userId)
				html.decodedToken = Assert.ok(await JsonHttpClient.getToken())
			})
		})
	},
	methods: {
		updateToken: async html => {
			const editedDecodedToken = JSON.parse(html.decodedToken.value)
			const { encoded } = Assert.ok(await JsonHttpClient.editToken({
				body: {
					userId: userId,
					internal: editedDecodedToken.internal,
					unsafe: editedDecodedToken.unsafe,
				},
			}))
		},
	},
}
