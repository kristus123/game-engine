export class UserDb {
	static users = Files.readJson("backend/user/userDb.json")

	static async addToken(encoded) {
		const userId = Tapi.userId(encoded)
		await this.updateToken(userId, encoded)
	}

	static async updateToken(userId, encoded) {
		const decoded = await ShaToken.decode(encoded)
		Assert.true(decoded.internal.userId == userId, "Token user ID does not match database key")
		const current = this.users[userId]
		this.users[userId] = {
			encoded: encoded,
			valid: current?.valid ?? true,
		}
		Files.writeJson("backend/user/userDb.json", this.users)
	}

	static getByUserId(userId) {
		return Assert.value(this.users[userId], `User not found: ${userId}`)
	}

	static makeInvalid(userId) {
		const user = this.getByUserId(userId)
		user.valid = false
		Files.writeJson("backend/user/userDb.json", this.users)
	}
}
