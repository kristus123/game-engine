export default {
	page: {
		persistOnClose: true,
	},
	onFirstDomAdd: ({ html }) => {

		html.selectToken.onChange(userId => {
			const response = Assert.ok(await JsonHttpClient.getToken({ body: { userId: userId } }))
			html.decodedToken.value = JSON.stringify(response.decoded, null, 2)
		})

		OtherUsers.onChange(() => {
			html.selectToken.clear()

			for const userId of [Token.userId, ...OtherUsers.userIds] {
				html.selectToken.append(H.option(userId.first(8), userId))
			}

			html.selectToken.value = Token.userId
		})
	},
	methods: {
		editToken: async html => {
			const editedDecodedToken = JSON.parse(html.decodedToken.value)
			const { encoded } = Assert.ok(await JsonHttpClient.editToken({
				body: {
					userId: html.selectToken.value,
					decoded: editedDecodedToken,
				},
			}))
		},
	},
}
