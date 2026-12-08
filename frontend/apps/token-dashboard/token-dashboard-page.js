const roleOptions = [
	{ label: "Anonymous", role: RoleEnum.UNSECURE },
	{ label: "User", role: RoleEnum.USER },
	{ label: "Admin", role: RoleEnum.ADMIN },
]

const roleLabel = role => roleOptions.find(option => option.role == role)?.label ?? "Unknown"
const roleClass = role => role == RoleEnum.ADMIN ? "role-admin" : role == RoleEnum.USER ? "role-user" : "role-anonymous"

export default {
	page: {
		persistOnClose: true,
	},
	onFirstDomAdd: ({ html }) => {
		const setStatus = (message, state="neutral") => {
			html.statusText.textContent = message
			html.status.dataset.state = state
		}
		const setConnection = connected => {
			html.connectionText.textContent = connected ? "Live updates connected" : "Reconnecting…"
			html.connectionDot.className = connected ? "connection-dot is-online" : "connection-dot is-offline"
		}
		const showToken = () => {
			html.roleBadge.textContent = roleLabel(Token.role)
			html.roleBadge.className = `role-badge ${roleClass(Token.role)}`
			html.userIdText.textContent = Token.userId
			html.revisionText.textContent = Token.decoded.internal.tokenRevision ?? "legacy"
			html.tokenText.value = Token.encodedToken
		}
		const createUserRow = (userId, role, isCurrentUser) => {
			const row = document.createElement("div")
			row.className = "user-row"

			const avatar = document.createElement("span")
			avatar.className = isCurrentUser ? "user-avatar current-avatar" : "user-avatar"
			avatar.textContent = isCurrentUser ? "Y" : "U"

			const details = document.createElement("div")
			details.className = "user-details"
			const name = document.createElement("strong")
			name.className = "user-name"
			name.textContent = isCurrentUser ? "This browser" : "Connected session"
			const id = document.createElement("code")
			id.className = "user-id"
			id.textContent = `${userId.slice(0, 8)}…${userId.slice(-5)}`
			id.title = userId
			details.append(name, id)

			const badge = document.createElement("span")
			badge.className = `role-badge ${roleClass(role)}`
			badge.textContent = roleLabel(role)
			row.append(avatar, details, badge)
			return row
		}
		const updateUsers = () => {
			const selectedUserId = html.targetUser.value
			html.targetUser.replaceChildren()
			html.targetUser.add(new Option(`This browser (${roleLabel(Token.role)})`, Token.userId))
			html.connectedUsersList.replaceChildren(createUserRow(Token.userId, Token.role, true))
			for const userId of OtherUsers.userIds {
				const role = OtherUsers.userRoles[userId]
				html.targetUser.add(new Option(`${roleLabel(role)} · ${userId}`, userId))
				html.connectedUsersList.append(createUserRow(userId, role, false))
			}
			if [...html.targetUser.options].some(option => option.value == selectedUserId) {
				html.targetUser.value = selectedUserId
			}
			const count = OtherUsers.userIds.length + 1
			html.connectedCount.textContent = count
			html.emptyUsers.hidden = OtherUsers.userIds.length > 0
		}

		showToken()
		updateUsers()
		setConnection(SocketClient.connected)
		for const { label, role } of roleOptions {
			html.roleSelect.add(new Option(label, role))
		}
		SocketClient.onOnline(() => setConnection(true))
		SocketClient.onOffline(() => setConnection(false))
		Token.onChange(() => {
			showToken()
			updateUsers()
		})
		OtherUsers.onChange(updateUsers)
		SocketClient.onClientMessage("TOKEN_ROLE_UPDATED", ({ data }) => {
			OtherUsers.setRole(data.userId, data.role)
			updateUsers()
			setStatus(`${data.userId} is now ${roleLabel(data.role)}.`, "success")
		})

		html.copyTokenButton.onClick(async () => {
			try {
				await navigator.clipboard.writeText(Token.encodedToken)
				setStatus("Current token copied.", "success")
			}
			catch (error) {
				setStatus("Could not copy token: " + error.message, "error")
			}
		})
		html.setRoleButton.onClick(async () => {
			const userId = html.targetUser.value
			const role = html.roleSelect.value
			setStatus("Updating role…")
			try {
				if userId == Token.userId {
					await Token.setRole(role)
					showToken()
					updateUsers()
					setStatus(`This browser is now ${roleLabel(role)}.`, "success")
				}
				else {
					SocketClient.sendToUser("SET_TOKEN_ROLE", userId, { role: role })
					setStatus(`Requested ${userId} to become ${roleLabel(role)}.`)
				}
			}
			catch (error) {
				setStatus("Role update failed: " + error.message, "error")
			}
		})
	},
}
