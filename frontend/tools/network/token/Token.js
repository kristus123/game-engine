export class Token {

	static _encoded = LocalValue("ENCODED_TOKEN", "NULL")
	static decoded = null

	static get encoded() {
		const t = this._encoded.value
		if t == "NULL" {
			return null
		}
		else {
			return t
		}
	}

	static set encoded(v) {
		this._encoded.value = Assert.value(v)
		this.decoded = Tapi.decode(this.encoded)
	}

	static async init() {
		Assert.false(SocketClient.connected)
		// token should be prepared before connecting to be socket client

		if this.encoded != null {
			this.decoded = Tapi.decode(this.encoded)
		}

		if this.encoded == null {
			const r = await Assert.ok(await JsonHttpClient.createToken())
			this.encoded = r.encoded
		}
		else {
			const r = await Assert.ok(await JsonHttpClient.editToken({
				body: {
					userId: this.userId,
					decoded: this.decoded,
				},
			}))
			this.encoded = r.encoded
		}

		SocketClient.onServerMessage("TOKEN_UPDATED", ({ data }) => {
			this.encoded = data.encoded
		})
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
