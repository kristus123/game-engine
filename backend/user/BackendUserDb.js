export class BackendUserDb {

	static users = Files.readJson("backend/user/userDb.json")

	static async addToken(encoded) {
		const userId = Tapi.userId(encoded)
		await this.updateToken(userId, encoded)
	}

	static async updateToken(userId, encoded) {
		const decoded = await ShaToken.decode(encoded)
		Assert.true(decoded.internal.userId == userId, "Token user ID does not match database key")

		this.users[userId] = {
			encoded: encoded,
		}

		Files.writeJson("backend/user/userDb.json", this.users)
	}

	static getByUserId(userId) {
		return Assert.value(this.users[userId], `User not found: ${userId}`)
	}
}
