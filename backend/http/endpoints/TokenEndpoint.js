UnsecureRoute.createToken = async ({ }) => {
	return {
		encoded: await ShaToken.create(),
	}
}

UnsecureRoute.updateToken = async ({ body }) => {
	return {
		encoded: await ShaToken.update(body.encoded)
	}
}

UnsecureRoute.setTokenRole = async ({ body }) => {
	return {
		encoded: await ShaToken.setRole(body.encoded, body.role)
	}
}
