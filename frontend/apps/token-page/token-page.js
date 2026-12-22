export default {
	page: {
		persistOnClose: true,
	},
	onFirstDomAdd: async ({ html }) => {

		html.selectToken.onChange(async userId => {
			const response = Assert.ok(await JsonHttpClient.getToken({ body: { userId: userId } }))
			html.decodedToken.value = response.decoded.prettifyJson()
		})

		html.selectToken.clear()

		html.selectToken.append(H.emptyOption("Select a token"))

		for const userId of await UserDb.getUserIds() {
			html.selectToken.append(H.option(userId.first(8), userId))
		}
	},
	methods: {
		editToken: async html => {
			try {
				Assert.ok(await JsonHttpClient.editToken({
					body: {
						userId: html.selectToken.value,
						decoded: JSON.parse(html.decodedToken.value),
					},
				}))
				
				Toast("Success! Token saved")
			}
			catch (e) {
				Toast("Error while saving token")
			}
		},
	},
}
