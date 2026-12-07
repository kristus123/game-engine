export class ShaToken {
	static async create() {
		const encoded = await this.encode({
			internal: {
				userId: crypto.randomUUID(),
				tokenRevision: 0,
				role: RoleEnum.UNSECURE,
				realName: "todo add real name",
			},
			unsafe: {
				age: "Your age",
				username: "New user",
			},
		})
		return encoded
	}

	static async decode(encoded) {
		await Sha.assertValid(encoded)
		const decoded = Tapi.decode(encoded)
		if decoded.internal.role != RoleEnum.UNSECURE {
			Assert.true(await ValidTokens.isValid(encoded), "Token is not active")
		}
		return decoded
	}

	static async encode({ internal, unsafe } = {}) {
		const i = Tapi.encodeJson(internal)
		const s = await Sha.sign(i)
		const u = Tapi.encodeJson(unsafe)

		return await Sha.assertValid(`${i}.${s}.${u}`)
	}

	static async update(encoded) {
		Assert.string(encoded)
		await Sha.assertValid(encoded)

		const decoded = Tapi.decode(encoded)
		if decoded.internal.role != RoleEnum.UNSECURE {
			Assert.true(await ValidTokens.isValid(encoded), "Token is not active")
		}
		const { internal, unsafe } = decoded

		internal.tokenRevision = (internal.tokenRevision ?? 0) + 1

		const updated = await this.encode({ internal, unsafe })
		if internal.role != RoleEnum.UNSECURE {
			await ValidTokens.makeValid(updated)
		}
		return updated
	}

	static async setRole(encoded, role) {
		Assert.string(encoded)
		Assert.either(role, [RoleEnum.UNSECURE, RoleEnum.USER, RoleEnum.ADMIN])
		await Sha.assertValid(encoded)
		const { internal, unsafe } = Tapi.decode(encoded)
		if internal.role != RoleEnum.UNSECURE {
			Assert.true(await ValidTokens.isValid(encoded), "Token is not active")
		}
		internal.role = role
		internal.tokenRevision = (internal.tokenRevision ?? 0) + 1
		const updated = await this.encode({ internal, unsafe })
		if role == RoleEnum.UNSECURE {
			ValidTokens.makeInvalid(internal.userId)
		}
		else {
			await ValidTokens.makeValid(updated)
		}
		return updated
	}

}
