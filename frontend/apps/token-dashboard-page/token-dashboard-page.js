activeUserId = null

async function loadToken(html) {
	try {
		const body = userId == Token.userId
			? { encoded: Token.encoded }
			: { userId: userId }

		activeUserId = userId

		const decoded = Assert.ok(await JsonHttpClient.decodeToken({ body: body }))

		html.decodedToken.value = JSON.stringify(decoded, null, 2) // todo try to set it to 4
	}
	catch (error) {
		activeUserId = null
		html.decodedToken.value = ""
	}
}

export default {
	page: {
		persistOnClose: true,
	},
	fields: () => ({
		loadedTarget: null,
		loadRequestId: 0,
	}),
	onFirstDomAdd: ({ html }) => {
		OtherUsers.onChange(() => {
			html.selectToken.replaceChildren()

			for const userId of [Token.userId, ...OtherUsers.userIds] {
				html.selectToken.append(H.option(userId, userId.slice(0, 8)))
			}
		})
	},
	methods: {
		updateToken: html => {
			const decoded = JSON.parse(html.decodedToken.value)
			const { encoded } = Assert.ok(await JsonHttpClient.editToken({
				body: {
					userId: userId,
					internal: decoded.internal,
					unsafe: decoded.unsafe,
				},
			}))
			if userId == Token.userId {
				Token.encoded = encoded
			}

			await loadToken(html, userId)
		},
	},
}
