export class OtherUsers {
	static {
		this.userIds = []
		this.userRoles = {}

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

	static add(userId) {
		if this.userIds.missing(userId) && userId != Token.userId {
			this.userIds.push(userId)
			this.onJoinListener.trigger(userId)
			this.onChangeListener.trigger({ userIds: this.userIds, userRoles: this.userRoles })
		}
		else {
			console.warn(`Received an existing user ID: ${userId}`)
		}
	}

	static remove(userId) {
		if this.userIds.includes(userId) {
			this.userIds.remove(userId)
			delete this.userRoles[userId]
			this.onLeaveListener.trigger(userId)
			this.onChangeListener.trigger({ userIds: this.userIds, userRoles: this.userRoles })
		}
	}

	static setRole(userId, role) {
		if this.userIds.includes(userId) && this.userRoles[userId] != role {
			this.userRoles[userId] = role
			this.onChangeListener.trigger({ userIds: this.userIds, userRoles: this.userRoles })
		}
	}

	static update(users) {
		const roles = Object.fromEntries(users.map(user => [user.userId, user.role]))
		const userIds = users.map(user => user.userId).filter(userId => userId != Token.userId)
		const diffs = this.userIds.unorderedDiff(userIds)

		// Set roles before add() notifies listeners so roster callbacks see a complete user record.
		for const userId of userIds {
			this.userRoles[userId] = roles[userId]
		}

		for const diff of diffs {
			if diff.add {
				this.add(diff.value)
			}
			else if diff.remove {
				this.remove(diff.value)
			}
		}

		this.onChangeListener.trigger({ userIds: this.userIds, userRoles: this.userRoles })
	}

	static onChange(callback) {
		callback({ userIds: this.userIds, userRoles: this.userRoles })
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
