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

	console.log(body.decoded)
	const userId = body.decoded.internal.userId

	const encoded = await ShaToken.update({
		decoded: body.decoded,
		expectedUserId: userId,
	})

	await UserDb.updateToken(userId, encoded)

	SocketServer.sendToUser(userId, {
		data: { encoded: encoded },
		metaHeaders: { action: "TOKEN_UPDATED" },
	})

	return { encoded: encoded }
}
