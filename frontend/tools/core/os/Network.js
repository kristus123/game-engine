export class Network {

	static online = false

	static _on = new Listener()
	static _off = new Listener()
	static _change = new Listener()

	static get offline() {
		return !this.online
	}

	static async httpCheck() {
		try {
			ChaosMonkey.maybeCrash("NETWORK_STATUS", 0.5)

			const body = await Assert.ok(await JsonHttpClient.ping({ timeoutMs: 3_000 }))
			Assert.true(body.pong)
			this.markOnline()
		}
		catch (e) {
			this.markOffline({ source: "http-check", name: e.name, message: e.message })
			throw e
		}
	}

	static {
		SocketClient.onOnline(() => this.markOnline())
		SocketClient.onOffline(closeInfo => this.markOffline({ source: "websocket-close", ...closeInfo }))

		window.addEventListener("online", () => {
			this.httpCheck().catch(() => {})
		})

		window.addEventListener("offline", () => {
			this.markOffline({ source: "browser-offline-event" })
		})

		setInterval(() => {
			this.httpCheck().catch(() => {})
		}, 5_000)
	}

	static onOnline(callback) {
		this._on.listen(callback)
	}

	static onOffline(callback) {
		this._off.listen(callback)
	}

	static onChange(callback) {
		this._change.listen(callback)
	}

	static markOnline() {
		if this.offline {
			console.log("online")
			this.online = true
			this._on.trigger()
			this._change.trigger(true)
		}
	}

	static markOffline(reason = {}) {
		if this.online {
			console.warn("offline", reason)
			this.online = false
			this._off.trigger(reason)
			this._change.trigger(false)
		}
	}

	static assertOnline() {
		Assert.true(this.online)
	}

}
