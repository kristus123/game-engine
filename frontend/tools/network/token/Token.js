export class Token {
	static {
		this.changeListener = Listener()
	}

	static encoded = LocalValue("ENCODED_TOKEN", "NULL")
	static decoded = null

	static get encodedToken() {
		const t = this.encoded.value
		if t == "NULL" {
			return null
		}
		else {
			return t
		}
	}

	static onChange(callback) {
		this.changeListener.listen(callback)
	}

	static async init() {
		const encoded = this.encoded.value == "NULL"
			? (await Assert.ok(await JsonHttpClient.createToken())).encoded
			: (await Assert.ok(await JsonHttpClient.updateToken({
				body: {
					encoded: this.encoded.value
				},
			}))).encoded

		this.encoded.value = encoded
		this.decoded = Tapi.decode(this.encoded.value)
		this.changeListener.trigger({ encoded: this.encoded.value, decoded: this.decoded })

		SocketClient.onClientMessage("UPDATE_TOKEN", async () => {
			await this.update()
			// Reconnect so the socket authenticates with the replacement token.
			SocketClient.webSocket?.close()
		})

		SocketClient.onClientMessage("SET_TOKEN_ROLE", async ({ data, metaHeaders }) => {
			await this.setRole(data.role, false)
			SocketClient.sendToUser("TOKEN_ROLE_UPDATED", metaHeaders.originUserId, {
				role: this.role,
				userId: this.userId,
			})
			SocketClient.webSocket?.close()
		})
	}

	static async update(callback = () => {}) {
		const s = Tapi.splitEncoded(this.encoded.value)
		const unsafe = Tapi.decodeString(s.unsafe)
		await callback(unsafe)
		const { encoded } = await Assert.ok(await JsonHttpClient.updateToken({
			body: { encoded: Tapi.combine(s.internal, s.internalSignature, Tapi.encodeJson(unsafe)) },
		}))
		this.encoded.value = encoded
		this.decoded = Tapi.decode(encoded)
		this.changeListener.trigger({ encoded: this.encoded.value, decoded: this.decoded })
	}

	static requestUpdateForAll() {
		SocketClient.sendToAllUsers("UPDATE_TOKEN", {})
	}

	static async setRole(role, reconnect=true) {
		Assert.either(role, [RoleEnum.UNSECURE, RoleEnum.USER, RoleEnum.ADMIN])
		const { encoded } = await Assert.ok(await JsonHttpClient.setTokenRole({
			body: { encoded: this.encoded.value, role: role },
		}))
		this.encoded.value = encoded
		this.decoded = Tapi.decode(encoded)
		this.changeListener.trigger({ encoded: this.encoded.value, decoded: this.decoded })
		// Reconnect so the socket authenticates with the replacement token.
		if reconnect {
			SocketClient.webSocket?.close()
		}
	}

	static get role() {
		return Assert.string(this.decoded.internal.role)
	}

	static get userId() {
		return Assert.uuid(this.decoded.internal.userId)
	}

	static get admin() {
		return this.role == RoleEnum.ADMIN
	}

	static assertAdmin() {
		Assert.true(this.admin)
	}

	static get user() {
		return this.role == RoleEnum.USER
	}

	static get name() {
		return Assert.string(this.decoded.internal.name)
	}
}
