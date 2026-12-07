export class PushNotification {
	static get supported() {
		return window.isSecureContext
			&& "serviceWorker" in navigator
			&& "PushManager" in window
			&& "Notification" in window
	}

	static async subscribe() {
		Assert.true(this.supported, "push not supported")
		Assert.true(ServiceWorker.ready)
		Assert.true(Notification.permission != "denied", "Push notifications are blocked by browser permissions")

		if Notification.permission != "granted" {
			const permission = await Notification.requestPermission()
			Assert.true(permission == "granted", "Push notification permission was not granted")
		}

		let subscription = await ServiceWorker.getSubscription()
		if !subscription {
			const { publicKey } = await JsonHttpClient.getVapidPublicKey()

			subscription = await ServiceWorker.registration.pushManager.subscribe({
				userVisibleOnly: true,
				applicationServerKey: B64.decodeBytes(publicKey),
			})
		}

		await JsonHttpClient.subscribe({ body: { subscription } })
		return subscription
	}

	static async unsubscribe() {
		Assert.true(this.supported)

		const subscription = await ServiceWorker.registration?.pushManager.getSubscription()
		if subscription {
			await JsonHttpClient.unsubscribe({ body: { endpoint: subscription.endpoint } })
			return await subscription.unsubscribe()
		}
		else {
			return false
		}
	}

	static push(title, body) {
		return JsonHttpClient.triggerNotification({ body: { title, body } })
	}
}
