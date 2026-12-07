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
		Assert.null(await ServiceWorker.getSubscription(), "already subscribed")

		if Notification.permission != "granted" {
			Assert.true(await Notification.requestPermission() == "granted", "Push notification permission was not granted")
		}

		const { publicKey } = await JsonHttpClient.getVapidPublicKey()

		const subscription = await ServiceWorker.registration.pushManager.subscribe({
			userVisibleOnly: true,
			applicationServerKey: B64.decodeBytes(publicKey),
		})
			
		await JsonHttpClient.subscribe({ body: { subscription } })
	}

	static async unsubscribe() {
		Assert.true(this.supported, "push not supported")
		Assert.true(ServiceWorker.ready)

		const subscription = Assert.value(await ServiceWorker.getSubscription(), "You are already unsubscribed")

		await JsonHttpClient.unsubscribe({ body: { endpoint: subscription.endpoint } })

		await subscription.unsubscribe()
	}

	static push(title, body) {
		return JsonHttpClient.triggerNotification({ body: { title, body } })
	}
}
