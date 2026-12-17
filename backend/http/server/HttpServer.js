import http from "http"

export class HttpServer {

	static activeServer = null
	static start() {

		Assert.null(this.activeServer, "HttpServer is already running")

		const server = http.createServer(async (req, res) => {
			Poop.addCorsHeaders(res)

			const encoded = await (async () => {
				const t = req.headers["token"]

				if t == undefined || t == "null" {
					return await ShaToken.create()
				}
				else if A.string(t) {
					return t
				}
				else {
					throw new Error("wtf is : " + t)
				}
			})()

			let decoded
			try {
				decoded = await ShaToken.decode(encoded)
			}
			catch (e) {
				Poop.sendJson(res, 401, {
					error: "invalid token",
				})
				return
			}

			const role = decoded.internal.role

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
							userId: decoded.internal.userId,
							encodedToken: encoded,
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
				// Preflight / CORS
				case "OPTIONS" {
					res.writeHead(204)
					res.end()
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
