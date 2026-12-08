export class OnlineLobbyManager {
	static {

		this.newLobbyListener = Listener()

		SocketClient.onClientMessage("CLIENT_CREATED_NEW_LOBBY", ({ data, metaHeaders }) => {
			const lobby = Lobbies.createExistingLobby(data.lobbyId, metaHeaders.originUserId, data.userObjects)

			this.newLobbyListener.trigger(lobby)
		})

		SocketClient.onClientMessage("CLIENT_JOINS_LOBBY", ({ data, metaHeaders }) => {
			Lobbies.join(data.lobbyId, metaHeaders.originUserId)
		})

		SocketClient.onClientMessage("CLIENT_LEAVES_LOBBY", ({ data, metaHeaders }) => {
			Lobbies.leave(data.lobbyId, metaHeaders.originUserId)
		})

		SocketClient.onClientMessage("SYNC_EXISTING_LOBBIES", ({ data }) => {
			const lobby = Lobbies.createExistingLobby(data.lobbyId, data.hostUserId, data.userObjects)

			this.newLobbyListener.trigger(lobby)
		})

		SocketClient.onClientMessage("UPDATE_LOBBY_CLIENT_OBJECT", ({ data, metaHeaders }) => {
			const userObject = Lobbies.userObject(data.lobbyId, metaHeaders.originUserId)

			userObject[data.key] = data.value
		})

	}

	static onNewLobby(callback) {
		this.newLobbyListener.listen(callback)
	}

	static updateLobbyObjectField(lobbyId, key, value) {
	}

	static notifyClientCreatedNewLobby(lobby) {
	}

	static notifyClientJoinsLobby(lobbyId) {
	}

	static notifyClientLeavesLobby(lobbyId) {

	}
}
