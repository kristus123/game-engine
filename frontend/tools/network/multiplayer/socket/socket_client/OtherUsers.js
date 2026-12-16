// It is not very clear that this is about connected users, so I guess we need to change this name to something better.
export class OtherUsers {
	static {
		this.userIds = []

		this.onJoinListener = Listener()
		this.onLeaveListener = Listener()

		this.onChangeListener = Listener()
	}

	static onJoin(callback) {
		this.onJoinListener.listen((userId) => callback(userId, (x) => this.onLeaveListener.listenOnce(x)))
		for const userId of this.userIds {
			callback(userId, (x) => this.onLeaveListener.listenOnce(x))
		}
	}

	static onLeave(callback) {
		this.onLeaveListener.listen(callback)
	}

	static add(userId) {
		if this.userIds.missing(userId) && userId != Token.userId {
			this.userIds.push(userId)
			this.onJoinListener.trigger(userId)
			this.onChangeListener.trigger({ userIds: this.userIds })
		}
		else {
			console.warn(`Received an existing user ID: ${userId}`)
		}
	}

	static remove(userId) {
		if this.userIds.includes(userId) {
			this.userIds.remove(userId)
			this.onLeaveListener.trigger(userId)
			this.onChangeListener.trigger({ userIds: this.userIds })
		}
	}

	static update(users) {
		const nextUserIds = users
			.map(user => typeof user == "string" ? user : user.userId)
			.filter(userId => userId != Token.userId)
		const previousUserIds = [...this.userIds]
		const addedUserIds = nextUserIds.filter(userId => !previousUserIds.includes(userId))
		const removedUserIds = previousUserIds.filter(userId => !nextUserIds.includes(userId))

		this.userIds.length = 0
		this.userIds.push(...nextUserIds)
		for const userId of addedUserIds {
			this.onJoinListener.trigger(userId)
		}
		for const userId of removedUserIds {
			this.onLeaveListener.trigger(userId)
		}
		this.onChangeListener.trigger({ userIds: this.userIds })
	}

	static onChange(callback) {
		callback({ userIds: this.userIds })
		this.onChangeListener.listen(callback)
	}

	static [Symbol.iterator]() {
		return this.userIds[Symbol.iterator]()
	}

	static onCountChange(callback) {
		callback(this.userIds.length)

		this.onJoinListener.listen(() => {
			return callback(this.userIds.length)
		})

		this.onLeaveListener.listen(() => {
			return callback(this.userIds.length)
		})
	}
}
