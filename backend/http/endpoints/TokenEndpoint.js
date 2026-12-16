UnsecureRoute.createToken = async ({ }) => {
	return {
		encoded: await ShaToken.create(),
	}
}

UnsecureRoute.getToken = async ({ body }) => {

	const encoded = UserDb.getByUserId(body.userId).encoded

	return {
		encoded: encoded,
		decoded: await ShaToken.decode(encoded),
	}
}

UnsecureRoute.decodeToken = async ({ body }) => {
	// it breaks the stanradtiaztion of always returning {} in the endpoints
	return await ShaToken.decode(body.encoded)
}

UnsecureRoute.editToken = async ({ body }) => {

	const encoded = await ShaToken.update({
		decoded: body.decoded,
		expectedUserId: body.userId,
	})

	await UserDb.updateToken(body.userId, encoded)

	SocketServer.sendToUser(body.userId, {
		data: { encoded: encoded },
		metaHeaders: { action: "TOKEN_UPDATED" },
	})

	return { encoded: encoded }
}
