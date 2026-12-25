// WebSocket.CONNECTING // 0
// WebSocket.OPEN       // 1
// WebSocket.CLOSING    // 2
// WebSocket.CLOSED     // 3

export class SocketClient {

	static {
		this.webSocket = null
		this._connectionPromise = null
		this._reconnectTimer = null
		this._socketConnected = false
		this._onlineListeners = Listener()
		this._offlineListeners = Listener()

		this.clientActionListener = ActionListener()
		this.serverActionListener = ActionListener()

		this.onRemovedUser = userId => {}

		this.serverActionListener.listen("UPDATE_USERS_LIST", ({ data }) => {
			const userIds = data.userIds ?? data.users.map(user => user.userId)
			const removedUserIds = OtherUsers.userIds.filter(userId => !userIds.includes(userId))
			OtherUsers.update(userIds)
			for const userId of removedUserIds {
				this.onRemovedUser(userId)
			}
		})

		this.serverActionListener.listen("USER_TO_USER", ({ data, metaHeaders }) => {
			this.clientActionListener.trigger(metaHeaders.subAction, { data: data, metaHeaders: metaHeaders })
		})

		this.serverActionListener.listen("NEW_USER_ID", ({ metaHeaders }) => {
			Assert.true(metaHeaders.targetUserId == Token.userId, "The socket server returned a different user ID")
		})

		setInterval(() => {
			const shouldCloseSocket = ChaosMonkey.maybe("SOCKET", 0.2)
			if shouldCloseSocket {
				this.webSocket?.close()
			}
		}, 5_00)
	}

	static async connect() {
		if this.connected {
			return
		}
		if this._connectionPromise != null {
			return this._connectionPromise
		}

		const connectionPromise = this.openConnection()
		this._connectionPromise = connectionPromise
		try {
			await connectionPromise
		}
		catch (error) {
			if this._connectionPromise == connectionPromise {
				this._connectionPromise = null
			}
			throw error
		}
	}

	static get connected() {
		return this.webSocket?.readyState == WebSocket.OPEN
	}

	static openConnection() {
		const connectionPromise = new Promise((resolve, reject) => {
			ChaosMonkey.maybeCrash("SOCKET")

			const url = new URL(Config.wsUrl)

			// The only value we are extracting from this token is the user ID.
			url.searchParams.set("encodedToken", Token.encoded)

			const nextSocket = new WebSocket(url)
			this.webSocket = nextSocket

			nextSocket.onopen = () => {
				if this.webSocket != nextSocket {
					return
				}

				console.log("WebSocket connection opened")
				this._connectionPromise = null
				clearTimeout(this._reconnectTimer)
				this._reconnectTimer = null

				if !this._firstConnect {
					this.onFirstConnect?.()
					this._firstConnect = true
				}

				this.onEveryConnect?.()
				if !this._socketConnected {
					this._socketConnected = true
					this._onlineListeners.trigger()
				}

				this.sendToServer("HOT_RELOAD_BACKEND_ID", {})

				resolve()
			}

			nextSocket.onclose = event => {
				if this.webSocket != nextSocket {
					return
				}

				this.webSocket = null
				this._connectionPromise = null
				if this._socketConnected {
					this._socketConnected = false
					this._offlineListeners.trigger({
						code: event.code,
						reason: event.reason,
						wasClean: event.wasClean,
					})
				}
				reject(new Error("Failed to connect to socket server"))

				if this._reconnectTimer != null {
					return
				}
				this._reconnectTimer = setTimeout(async () => {
					this._reconnectTimer = null
					try {
						await this.connect()
					}
					catch (error) {
						console.error(error)
					}
				}, 1000)

				console.warn("Socket connection lost", {
					code: event.code,
					reason: event.reason,
					wasClean: event.wasClean,
				})
			}

			nextSocket.onmessage = e => {
				const message = JSON.parse(e.data)

				this.serverActionListener.trigger(message.metaHeaders.action, {
					data: message.data,
					metaHeaders: message.metaHeaders,
				})
			}
		})

		return connectionPromise
	}

	static async connectIfNotConnected() {
		return this.connect()
	}

	static sendToServer(action, data={}, additionalMetaHeaders = {}) {

		Assert.true(this.connected, "Not allowed to call .send() if socket connection not open.")

		Retry(3, () => {
			ChaosMonkey.maybeCrash("SOCKET")
			this.webSocket.send(JSON.stringify({
				data: data,
				metaHeaders: {
					...additionalMetaHeaders,
					action: action,
					originUserId: Token.userId,
				},
			}))
		})
	}

	static sendToUser(subAction, targetUserIds, data) {
		const userIds = Array.isArray(targetUserIds) ? targetUserIds : [targetUserIds]

		if userIds.empty {
			return
		}

		const targetHeaders = Array.isArray(targetUserIds)
			? { targetUserIds: userIds }
			: { targetUserId: targetUserIds }

		this.sendToServer("USER_TO_USER", data, {
			...targetHeaders,
			subAction: subAction,
		})
	}

	static sendToOtherUsers(subAction, data) {
		this.sendToUser(subAction, [...OtherUsers.userIds], data)
	}

	static sendToAllUsers(subAction, data) {
		this.sendToUser(subAction, [...OtherUsers.userIds, Token.userId], data)
	}

	static onServerMessage(action, callback) {
		this.serverActionListener.listen(action, callback)
	}

	static onClientMessage(action, callback) {
		this.clientActionListener.listen(action, callback)
	}

	static onOnline(callback) {
		this._onlineListeners.listen(callback)
	}

	static onOffline(callback) {
		this._offlineListeners.listen(callback)
	}

}
