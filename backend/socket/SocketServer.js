import { WebSocket, WebSocketServer } from "ws"

export class SocketServer {

	static {
		this.actions = {}
		this.server = null
		this.heartbeatTimer = null

		this.on("USER_TO_USER", ({ userId, data, metaHeaders }) => {

			const targetUserIds = Always.list(Assert.onlyOneValue(
				metaHeaders.targetUserIds, metaHeaders.targetUserId,
			)).assertValues()

			for const targetUserId of targetUserIds {
				for const target of SocketClients.clientsFromUserId(targetUserId) {
					this.sendToClient(target, {
						data: data,
						metaHeaders: {
							action: "USER_TO_USER",
							subAction: metaHeaders.subAction,
							originUserId: userId,
							targetUserId: targetUserId,
						},
					})
				}
			}
		})
	}

	static async start(server, { onJoin, onLeave } = {}) { // allow-null
		this.server = new WebSocketServer({ server: server })
		// Most sockets are idle; ping/pong prevents tunnel idle timeouts and detects dead links for client reconnect.
		this.heartbeatTimer = setInterval(() => {
			const activeServer = this.server
			if !activeServer {
				return
			}
			for const client of activeServer.clients {
				if client.readyState != WebSocket.OPEN {
					continue
				}
				if client.isAlive == false {
					client.terminate()
					continue
				}
				client.isAlive = false
				client.ping()
			}
		}, 30_000)
		this.heartbeatTimer.unref()

		this.server.on("connection", async (client, request) => {
			client.isAlive = true
			client.on("pong", () => {
				client.isAlive = true
			})
			const params = new URLSearchParams(request.url.split("?")[1])
			let userId
			let closed = false
			const pendingMessages = []

			const handleMessage = m => {
				const message = JSON.parse(m)
				const metaHeaders = message.metaHeaders

				if this.actions[metaHeaders.action] != null {
					this.actions[metaHeaders.action]({
						client: client,
						userId: userId,
						data: message.data,
						metaHeaders: metaHeaders,
					})
				}
				else {
					throw new Error(metaHeaders.action + " does not exist")
				}
			}

			client.on("message", m => {
				if userId == null {
					pendingMessages.push(m)
				}
				else {
					handleMessage(m)
				}
			})

			client.on("close", (code, reason) => {
				closed = true
				if userId == null {
					return
				}

				const lastConnection = SocketClients.remove(client)
				onLeave?.({ userId: userId, lastConnection: lastConnection })

				console.log(`${userId} has disconnected`, { code, reason: reason.toString() })

				if lastConnection {
					SfuServer.closeConnectionWithUser(userId)
				}
				this.sendUsersList(userId)
			})

			try {
				const encodedToken = params.get("encodedToken")
				const decoded = await ShaToken.decode(encodedToken)
				userId = Assert.string(decoded.internal.userId)
			}
			catch {
				pendingMessages.length = 0
				client.close(1008, "Invalid token")
				return
			}

			if closed || client.readyState != WebSocket.OPEN {
				pendingMessages.length = 0
				return
			}

			SocketClients.add(client, userId)
			onJoin?.({ client: client, userId: userId })

			this.sendToClient(client, {
				data: {},
				metaHeaders: {
					action: "NEW_USER_ID",
					originUserId: userId,
				},
			})

			console.log(`${userId} has connected`)

			this.sendUsersList(userId)

			for const message of pendingMessages {
				handleMessage(message)
			}
			pendingMessages.length = 0
		})

		await new Promise((resolve, reject) => {
			if server.listening {
				resolve()
				return
			}

			const onListening = () => {
				server.off("error", onError)
				resolve()
			}
			const onError = error => {
				server.off("listening", onListening)
				reject(error)
			}
			server.once("listening", onListening)
			server.once("error", onError)
		})
	}

	static sendUsersList(originUserId) {
		this.sendToEveryone({
			data: {
				userIds: SocketClients.userIds,
			},
			metaHeaders: {
				action: "UPDATE_USERS_LIST",
				originUserId: originUserId,
			},
		})
	}

	static async stop() {
		const server = this.server
		if !server {
			return
		}

		this.server = null
		clearInterval(this.heartbeatTimer)
		this.heartbeatTimer = null
		for const client of server.clients {
			client.terminate()
		}

		await new Promise(resolve => server.close(resolve))
	}

	static on(action, callback) {
		if this.actions[action] {
			throw new Error("can't add duplicate action: " + action)
		}
		else {
			this.actions[action] = callback
		}
	}

	static sendToOtherUsers(originClient, { data = {}, metaHeaders = {} } = {}) {
		const originUserId = SocketClients.userIdFrom(originClient)
		const targetUserIds = SocketClients.userIds.filter(userId => userId != originUserId)

		this.sendToUsers(targetUserIds, {
			data: data,
			metaHeaders: {
				...metaHeaders,
				originUserId: originUserId,
			},
		})
	}

	static sendToEveryone({ data = {}, metaHeaders = {} } = {}) {
		const clients = [...SocketClients.all]

		this.sendToClients(clients, {
			data: data,
			metaHeaders: metaHeaders,
		})
	}

	static sendToClient(client, { data = {}, metaHeaders = {} } = {}) {
		const userMetaHeaders = { ...metaHeaders, targetUserId: SocketClients.userIdFrom(client) }
		client.send(JSON.stringify({ data: data, metaHeaders: userMetaHeaders }))
	}

	static sendToUser(userId, { data = {}, metaHeaders = {} } = {}) {
		const userMetaHeaders = { ...metaHeaders }
		delete userMetaHeaders.targetUserId
		delete userMetaHeaders.targetUserIds
		userMetaHeaders.targetUserId = userId

		this.sendToClients(SocketClients.clientsFromUserId(userId), {
			data: data,
			metaHeaders: userMetaHeaders,
		})
	}

	static sendToUsers(userIds, { data = {}, metaHeaders = {} } = {}) {
		for const userId of userIds {
			this.sendToUser(userId, { data: data, metaHeaders: metaHeaders })
		}
	}

	static sendToClients(clients, { data = {}, metaHeaders = {} } = {}) {
		for const client of clients {
			this.sendToClient(client, { data: data, metaHeaders: metaHeaders })
		}
	}

}
