import http from "http"

export class HttpServer {

	static activeServer = null

	static start() {

		Assert.null(this.activeServer, "HttpServer is already running")

		const server = http.createServer(async (req, res) => {
			Poop.addCorsHeaders(res)

			if req.method == "OPTIONS" {
				res.writeHead(204)
				res.end()
				return
			}

			let decoded = null
			let userId = "USER_ID_MISSING"
			let role = RoleEnum.UNSECURE

			// client sends a "null" string if token not present
			if req.headers["token"] && req.headers["token"] != "null" {
				try {
					decoded = await ShaToken.decode(req.headers["token"])
					userId = decoded.internal.userId
					role = decoded.internal.role
				}
				catch (e) {
					Poop.sendJson(res, 401, {
						error: "invalid token",
					})
					return
				}
			}

			switch req.method {
				case "GET" {
					try {
						// todo need to add some role validation
						const fileName = Poop.routeName(req) // todo make a Poop.fileName
						Assert.true(fileName.startsWith("public_folder/"))
						Poop.streamFile(req, res, fileName)
					}
					catch (e) {
						Poop.sendJson(res, 500, {
							error: e + " : GET endpoint : " + req.url,
						})
					}
				}
				case "POST" {
					try {
						return await Poop.formatResponse(res, await (await Poop.route(req, role))({
							req: req,
							res: res,
							userId: userId,
							encodedToken: req.headers["token"],
							body: await HttpBody(req),
							headers: req.headers,
							params: Poop.getQueryParameters(req),
						}))
					}
					catch (e) {
						console.log(e)
						Poop.sendJson(res, 500, {
							error: "error: " + e,
						})
					}
				}
				default {
					Poop.sendJson(res, 500, {
						error: "unsupported http method: " + req.method,
					})
				}
			}
		})

		server.listen(3000, "0.0.0.0")

		this.activeServer = server
	}

	static async stop() {
		Assert.value(this.activeServer)

		const server = this.activeServer
		this.activeServer = null
		await new Promise((resolve, reject) => {
			server.close(error => error ? reject(error) : resolve())
			server.closeAllConnections()
		})
	}

}
