export class ValidTokens {
	static tokens = ValidTokens.load()

	static load() {
		const saved = FileDb.getFile("token/validToken.json") ?? FileDb.getFile("token/active.json") ?? {}
		const entries = Array.isArray(saved)
			? saved.filter(entry => Array.isArray(entry) && entry.length == 2)
			: Object.entries(saved)
		const tokens = new Map(entries)
		ValidTokens.save(tokens)
		FileDb.deleteFile("token/active.json")
		return tokens
	}

	static async fingerprint(encoded) {
		const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(encoded))
		return Buffer.from(digest).toString("hex")
	}

	static async isValid(encoded) {
		const { userId } = Tapi.decode(encoded).internal
		return this.tokens.get(userId) == await this.fingerprint(encoded)
	}

	static async makeValid(encoded) {
		const { userId } = Tapi.decode(encoded).internal
		this.tokens.set(userId, await this.fingerprint(encoded))
		this.save()
	}

	static makeInvalid(userId) {
		this.tokens.delete(userId)
		this.save()
	}

	static save(tokens = this.tokens) {
		FileDb.saveFile("token/validToken.json", Object.fromEntries(tokens))
	}
}
