async function loadToken(html) {
	try {
		const body = userId == Token.userId
			? { encoded: Token.encoded }
			: { userId: userId }

		html.fields.loadedTarget = userId

		const decoded = Assert.ok(await JsonHttpClient.decodeToken({ body: body }))

		html.tokenJson.value = JSON.stringify(decoded, null, 2) // todo try to set it to 4
	}
	catch (error) {
		html.fields.loadedTarget = null
		html.tokenJson.value = ""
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
		html.tokenTarget.addEventListener("change", async () => {
			html.fields.loadedTarget = null
			await loadToken(html)
		})
		OtherUsers.onChange(() => {
			html.selectToken.replaceChildren()

			for const userId of [Token.userId, ...OtherUsers.userIds] {
				html.selectToken.append(H.option(userId, userId.slice(0, 8)))
			}
		})
	},
	methods: {
		updateToken: html => {
			const userId = html.tokenTarget.value
			const decoded = JSON.parse(html.tokenJson.value)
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
			if html.tokenTarget.value == userId {
				html.fields.loadedTarget = null
				await loadToken(html, userId)
			}
		},
	},
}
