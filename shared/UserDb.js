export class UserDb {

	static async getUserIds() {
		const response = Assert.ok(await JsonHttpClient.userIds())
		return response.userIds
	}

}
