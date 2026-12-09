function roleName(role) {
	return role?.replace("ROLE_", "") ?? "Unknown"
}

function renderTargets(html) {
	const userIds = [Token.userId, ...OtherUsers.userIds]
	const previousTarget = html.tokenTarget.value
	const selectedTarget = userIds.includes(previousTarget) ? previousTarget : Token.userId
	html.tokenTarget.replaceChildren()

	for const userId of userIds {
		const option = document.createElement("option")
		option.value = userId
		option.textContent = userId == Token.userId ? "This browser" : `User ${userId.slice(0, 8)}`
		html.tokenTarget.append(option)
	}

	html.tokenTarget.value = selectedTarget

	if html.fields.loadedTarget != selectedTarget {
		loadToken(html, selectedTarget)
	}
}

async function loadToken(html, userId = html.tokenTarget.value) {
	const requestId = ++html.fields.loadRequestId
	html.saveToken.disabled = true
	html.status.textContent = "Loading token…"

	try {
		const body = userId == Token.userId
			? { encoded: Token.encoded }
			: { userId: userId }
		const decoded = Assert.ok(await JsonHttpClient.decodeToken({ body: body }))
		if requestId != html.fields.loadRequestId || html.tokenTarget.value != userId {
			return
		}

		html.fields.loadedTarget = userId
		html.currentUserId.textContent = decoded.internal.userId
		html.currentRole.textContent = roleName(decoded.internal.role)
		html.currentRoleName.textContent = roleName(decoded.internal.role)
		html.tokenJson.value = JSON.stringify({ internal: decoded.internal, unsafe: decoded.unsafe }, null, 2)
		html.saveToken.disabled = false
		html.status.textContent = "Token details loaded."
	}
	catch (error) {
		if requestId != html.fields.loadRequestId {
			return
		}
		html.fields.loadedTarget = null
		html.currentUserId.textContent = userId
		html.currentRole.textContent = "Unavailable"
		html.currentRoleName.textContent = "Unavailable"
		html.tokenJson.value = ""
		html.status.textContent = `Could not decode token: ${error.message}`
	}
}

async function saveToken(html) {
	const userId = html.tokenTarget.value
	try {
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
			html.status.textContent = "Token saved."
			await loadToken(html, userId)
		}
		else {
			html.status.textContent = `Token saved for ${userId}.`
		}
	}
	catch (error) {
		html.status.textContent = `Could not save token: ${error.message}`
	}
}

export default {
	page: { persistOnClose: true },
	fields: () => ({ loadedTarget: null, loadRequestId: 0 }),
	onFirstDomAdd: ({ html }) => {
		html.tokenTarget.addEventListener("change", () => {
			html.fields.loadedTarget = null
			loadToken(html)
		})
		OtherUsers.onChange(() => renderTargets(html))
	},
	methods: {
		refresh: html => loadToken(html),
		saveToken: html => saveToken(html),
	},
}
