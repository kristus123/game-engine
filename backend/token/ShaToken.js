// todo we should add a lastLoggedIn
// this will be useful

export class ShaToken {
	static async create() {
		const encoded = await this.encode({
			internal: {
				environment: Env.active,
				userId: crypto.randomUUID(),
				role: RoleEnum.UNSECURE,
				realName: "todo add real name",
			},
			unsafe: {
				age: "Your age",
				nickname: "New user",
			},
		})

		await BackendUserDb.addToken(encoded)

		return encoded
	}

	static async encode({ internal, unsafe } = {}) {
		const i = Tapi.encodeJson(internal)
		const s = await Sha.sign(i)
		const u = Tapi.encodeJson(unsafe)

		return await Sha.assertValid(`${i}.${s}.${u}`)
	}

	static async decode(encoded) {
		await Sha.assertValid(encoded)

		return Tapi.decode(encoded)
	}

	static async edit({ decoded, userId } = {}) {
		Assert.object(decoded)
		Assert.object(decoded.internal)
		Assert.object(decoded.unsafe)
		Assert.true(decoded.internal.userId == userId, "Token edits cannot change the user ID")
		Assert.either(decoded.internal.role, [RoleEnum.UNSECURE, RoleEnum.USER, RoleEnum.ADMIN])

		const encoded = await this.encode({
			internal: decoded.internal,
			unsafe: decoded.unsafe,
		})

		await BackendUserDb.updateToken(userId, encoded)

		return encoded
	}

}
