export class ShaToken {
	static async create() {
		return await this.encode({
			internal: {
				userId: crypto.randomUUID(),
				role: RoleEnum.UNSECURE,
				realName: "todo add real name",
			},
			unsafe: {
				age: "Your age",
				nickname: "New user",
			},
		})
	}

	static async encode({ internal, unsafe } = {}) {
		const i = Tapi.encodeJson(internal)
		const s = await Sha.sign(i)
		const u = Tapi.encodeJson(unsafe)

		return await Sha.assertValid(`${i}.${s}.${u}`)
	}

	static async decode(encoded) {
		await Sha.assertValid(encoded)

		const decoded = Tapi.decode(encoded)

		if decoded.internal.role != RoleEnum.UNSECURE {
			Assert.true(await TrustedTokens.isValid(encoded), "Token is not active")
		}
		return decoded
	}

	static async update(encoded) {
		Assert.string(encoded)
		await Sha.assertValid(encoded)

		const decoded = Tapi.decode(encoded)
		if decoded.internal.role != RoleEnum.UNSECURE {
			Assert.true(await TrustedTokens.isValid(encoded), "Token is not active")
		}
		const { internal, unsafe } = decoded

		const updated = await this.encode({ internal, unsafe })
		if internal.role != RoleEnum.UNSECURE {
			await TrustedTokens.makeValid(updated)
		}
		return updated
	}

	static async setRole(encoded, role) {
		Assert.string(encoded)
		Assert.either(role, [RoleEnum.UNSECURE, RoleEnum.USER, RoleEnum.ADMIN])
		await Sha.assertValid(encoded)

		const { internal, unsafe } = Tapi.decode(encoded)
		if internal.role != RoleEnum.UNSECURE {
			Assert.true(await TrustedTokens.isValid(encoded), "Token is not active")
		}
		internal.role = role
		const updated = await this.encode({ internal, unsafe })
		if role == RoleEnum.UNSECURE {
			TrustedTokens.makeInvalid(internal.userId)
		}
		else {
			await TrustedTokens.makeValid(updated)
		}
		return updated
	}

}
