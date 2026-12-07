export default () => {

	function update(html, subscribed) {
		html.toggleButton.textContent = subscribed ? "Disable notifications" : "Enable notifications"
		html.status.textContent = subscribed ? "Notifications are enabled" : "Notifications are disabled"
		html.toggleButton.disabled = !PushNotification.supported || !ServiceWorker.ready
	}

	function showError(html, error) {
		html.status.textContent = error?.message || "Could not update push notification settings"
	}


	return {
		fields: () => ({ subscribed: false, busy: false }),
		onFirstDomAdd: ({ html }) => {
			html.toggleButton.onClick(async () => {
				if html.fields.busy {
					return
				}

				html.fields.busy = true
				html.toggleButton.disabled = true
				let error = null
				try {
					if html.fields.subscribed {
						await PushNotification.unsubscribe()
						html.fields.subscribed = false
					}
					else {
						await PushNotification.subscribe()
						html.fields.subscribed = true
					}
				}
				catch (caughtError) {
					error = caughtError
				}
				finally {
					try {
						html.fields.subscribed = !!await ServiceWorker.getSubscription()
					}
					catch (caughtError) {
						error ??= caughtError
					}
					update(html, html.fields.subscribed)
					if error {
						showError(html, error)
					}
					html.fields.busy = false
					html.toggleButton.disabled = !PushNotification.supported || !ServiceWorker.ready
				}
			})
		},
		onDomAdd: async ({ html }) => {
			if !PushNotification.supported {
				html.status.textContent = "Push notifications are not supported"
				html.toggleButton.disabled = true
				return
			}
			if !ServiceWorker.ready {
				html.status.textContent = "Push notifications are not ready"
				html.toggleButton.disabled = true
				return
			}

			try {
				html.fields.subscribed = !!await ServiceWorker.getSubscription()
				update(html, html.fields.subscribed)
			}
			catch (error) {
				showError(html, error)
			}
		},
	}
}
