export class ShaToken {
	static async create() {
		return await this.encode({
			internal: {
				userId: crypto.randomUUID(),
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

		return Tapi.decode(encoded)
	}

	static async update(encoded) {
		Assert.string(encoded)
		await Sha.assertValid(encoded)

		const decoded = Tapi.decode(encoded)
		const { internal, unsafe } = decoded

		return await this.encode({ internal, unsafe })
	}

}
