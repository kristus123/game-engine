export class TrustedTokens {

	static trustedTokens = Files.readJson("backend/token/trustedTokens.json")

	static async isValid(encoded) {
		return this.trustedTokens[Tapi.userId(encoded)] == await encoded.sha256Hex()
	}

	static async makeValid(encoded) {
		this.trustedTokens[Tapi.userId(encoded)] = await encoded.sha256Hex()

		Files.writeJson("backend/token/trustedTokens.json", this.trustedTokens)
	}

	static makeInvalid(userId) {
		delete this.trustedTokens[userId]

		Files.writeJson("backend/token/trustedTokens.json", this.trustedTokens)
	}

}
