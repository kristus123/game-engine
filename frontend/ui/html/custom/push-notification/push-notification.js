export default () => {
	let subscribed = false
	let busy = false

	function update(html, subscribed) {
		html.toggle.content = subscribed ? "Disable notifications" : "Enable notifications"
		html.span.content = subscribed ? "Notifications are enabled" : "Notifications are disabled"
		html.toggle.disabled = !PushNotification.supported || !ServiceWorker.ready
	}

	return {
		onFirstDomAdd: ({ html }) => {
			html.toggle.onClick(async () => {
				if busy {
					return
				}

				busy = true
				html.toggle.disabled = true
				let error = null
				try {
					if subscribed {
						await PushNotification.unsubscribe()
						subscribed = false
					}
					else {
						await PushNotification.subscribe()
						subscribed = true
					}
				}
				catch (caughtError) {
					error = caughtError
				}
				finally {
					try {
						subscribed = !!await ServiceWorker.getSubscription()
					}
					catch (caughtError) {
						error ??= caughtError
					}
					update(html, subscribed)
					if error {
						html.span.content = error?.message || "Could not update push notification settings"
					}
					busy = false
					html.toggle.disabled = !PushNotification.supported || !ServiceWorker.ready
				}
			})
		},
		onDomAdd: async ({ html }) => {
			if !PushNotification.supported {
				html.span.content = "Push notifications are not supported"
				html.toggle.disabled = true
				return
			}
			if !ServiceWorker.ready {
				html.span.content = "Push notifications are not ready"
				html.toggle.disabled = true
				return
			}

			try {
				subscribed = !!await ServiceWorker.getSubscription()
				update(html, subscribed)
			}
			catch (error) {
				html.span.content = error?.message || "Could not update push notification settings"
			}
		},
	}
}
