UnsecureRoute.createToken = async ({ }) => {
	return {
		encoded: await ShaToken.create(),
	}
}

UnsecureRoute.getToken = async ({ body }) => {
	return {
		encoded: await ShaToken.update(body.userId)
	}
}

UnsecureRoute.updateToken = async ({ body }) => {
	return {
		encoded: await ShaToken.update(body.encoded)
	}
}

UnsecureRoute.decodeToken = async ({ body, encodedToken }) => {
	const encoded = body.userId != null
		? Assert.value(SocketClients.tokenFromUserId(body.userId), "User is not connected")
		: body.encoded ?? encodedToken
	const decoded = await ShaToken.decode(encoded)
	if body.userId != null {
		Assert.true(decoded.internal.userId == body.userId)
	}
	return {
		internal: decoded.internal,
		internalSignature: decoded.internalSignature,
		unsafe: decoded.unsafe,
	}
}

UnsecureRoute.editToken = async ({ body, encodedToken, userId }) => {
	const targetUserId = body.userId ?? userId
	const currentEncoded = SocketClients.tokenFromUserId(targetUserId)
		?? (targetUserId == userId ? encodedToken : null)
	Assert.value(currentEncoded, "User is not connected")
	const current = await ShaToken.decode(currentEncoded)
	Assert.true(current.internal.userId == targetUserId)

	const internal = { ...current.internal, ...body.internal }
	const unsafe = body.unsafe ?? current.unsafe
	Assert.true(internal.userId == targetUserId, "Token edits cannot change the user ID")
	Assert.either(internal.role, [RoleEnum.UNSECURE, RoleEnum.USER, RoleEnum.ADMIN])

	const encoded = await ShaToken.encode({ internal: internal, unsafe: unsafe })
	SocketClients.updateToken(targetUserId, encoded)
	SocketServer.sendToUser(targetUserId, {
		data: { encoded: encoded },
		metaHeaders: { action: "TOKEN_UPDATED" },
	})

	return { encoded: encoded }
}
