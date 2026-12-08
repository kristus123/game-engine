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
		if this.encoded == null {
			const r = await Assert.ok(await JsonHttpClient.createToken())
			this.encoded = r.encoded
		}
		else {
			const r = await Assert.ok(await JsonHttpClient.updateToken({
				body: {
					encoded: this.encoded,
				},
			}))
			this.encoded = r.encoded
		}

		SocketClient.onServerMessage("TOKEN_UPDATED", ({ data }) => {
			// todo - when will this happen?
			// also, it needs to update itself in socket as well
			// so we need to palce the logic at a centraliazed place
			// it is not clear that the socket client is also dependent on the token.
			// Token.onUpdated(encoed => {
			// 
			// })
			//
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
