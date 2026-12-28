export default () => {

	function update(html, subscribed) {
		html.toggle.content = subscribed ? "Disable notifications" : "Enable notifications"
		html.span.content = subscribed ? "Notifications are enabled" : "Notifications are disabled"
		html.toggle.disabled = !PushNotification.supported || !ServiceWorker.ready
	}

	return {
		fields: {
			subscribed: false,
			busy: false,
		},
		onFirstDomAdd: ({ html }) => {
			html.toggle.onClick(async () => {
				if html.fields.busy {
					return
				}

				html.fields.busy = true
				html.toggle.disabled = true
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
						html.span.content = error?.message || "Could not update push notification settings"
					}
					html.fields.busy = false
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
				html.fields.subscribed = !!await ServiceWorker.getSubscription()
				update(html, html.fields.subscribed)
			}
			catch (error) {
				html.span.content = error?.message || "Could not update push notification settings"
			}
		},
	}
}
