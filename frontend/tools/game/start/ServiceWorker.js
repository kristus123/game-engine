export class ServiceWorker {

	static registration = null
	static ready = false

	static async init() {
		if "serviceWorker" in navigator {
			await navigator.serviceWorker.register("/serviceWorker.js")
			this.registration = await navigator.serviceWorker.ready
			this.ready = true
		}
	}

	static unregister() {
		navigator.serviceWorker.getRegistrations().then(registrations => {
			for const registration of registrations {
				registration.unregister()
			}
		})
	}

	static async getSubscription() {
		Assert.true(this.ready)
		return await this.registration.pushManager.getSubscription()
	}
}
