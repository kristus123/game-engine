export default {
	page: {
		persistOnClose: true,
	},
	onFirstDomAdd: ({ html }) => {
		const showToken = () => {
			html.roleText.textContent = Token.role
			html.userIdText.textContent = Token.userId
			html.revisionText.textContent = Token.decoded.internal.tokenRevision ?? "legacy"
		}
		const updateUsers = () => {
			const selectedUserId = html.targetUser.value
			html.targetUser.replaceChildren()
			html.targetUser.add(new Option(`This browser (${Token.userId})`, Token.userId))
			for const userId of OtherUsers.userIds {
				html.targetUser.add(new Option(userId, userId))
			}
			if [...html.targetUser.options].some(option => option.value == selectedUserId) {
				html.targetUser.value = selectedUserId
			}
		}

		showToken()
		updateUsers()
		for const [label, role] of [["Insecure", RoleEnum.UNSECURE], ["User", RoleEnum.USER], ["Admin", RoleEnum.ADMIN]] {
			html.roleSelect.add(new Option(label, role))
		}
		OtherUsers.onJoin((userId, onLeave) => {
			updateUsers()
			onLeave(updateUsers)
		})
		SocketClient.onClientMessage("TOKEN_ROLE_UPDATED", ({ data }) => {
			html.status.textContent = `${data.userId} is now ${data.role}.`
		})

		html.updateButton.onClick(() => {
			Token.requestUpdateForAll()
			html.status.textContent = "Requested every connected token to refresh."
		})
		html.setRoleButton.onClick(async () => {
			const userId = html.targetUser.value
			const role = html.roleSelect.value
			html.status.textContent = "Updating token role…"
			try {
				if userId == Token.userId {
					await Token.setRole(role)
					showToken()
					html.status.textContent = `This token is now ${role}.`
				}
				else {
					SocketClient.sendToUser("SET_TOKEN_ROLE", userId, { role: role })
					html.status.textContent = `Requested ${userId} to become ${role}.`
				}
			}
			catch (error) {
				html.status.textContent = "Role update failed: " + error.message
			}
		})
	},
}
