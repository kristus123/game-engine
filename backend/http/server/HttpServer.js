import http from "http"

export class HttpServer {

	static activeServer = null
	static ready = false

	static markReady() {
		this.ready = true
	}

	static markNotReady() {
		this.ready = false
	}

	static start() {
		this.ready = false
		if this.activeServer {
			throw new Error("HttpServer is already running")
		}
		else {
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
						break
					}
					case "POST" {
						try {
							const returnValue = await (await Poop.route(req, role))({
								req: req,
								res: res,
								userId: decoded.internal.userId,
								encodedToken: encoded,
								body: await HttpBody(req),
								headers: req.headers,
								params: Poop.getQueryParameters(req),
							})

							return await Poop.formatResponse(res, returnValue)
						}
						catch (e) {
							console.log(e)
							Poop.sendJson(res, 500, {
								error: "error: " + e,
							})
						}
						break
					}
					// Preflight / CORS
					case "OPTIONS" {
						res.writeHead(204)
						res.end()
						break
					}
					default {
						Poop.sendJson(res, 500, {
							error: "unsupported http method: " + req.method,
						})
						break
					}
				}
			})

			server.listen(3000, "0.0.0.0")

			this.activeServer = server
		}
	}

	static async stop() {
		this.ready = false
		if this.activeServer {
			const server = this.activeServer
			this.activeServer = null
			await new Promise((resolve, reject) => {
				server.close(error => error ? reject(error) : resolve())
				server.closeAllConnections()
			})
		}
	}

}
