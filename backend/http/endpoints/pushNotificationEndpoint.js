import webPush from "web-push"

const vapidKeys = webPush.generateVAPIDKeys()

webPush.setVapidDetails(
	"mailto:example@yourdomain.org",
	vapidKeys.publicKey,
	vapidKeys.privateKey
)

let subscriptions = []

UnsecureRoute.getVapidPublicKey = () => {
	return {
		publicKey: vapidKeys.publicKey.replace(/-/g, "+").replace(/_/g, "/")
	}
}

UnsecureRoute.subscribe = ({ body }) => {
	subscriptions = subscriptions.filter(item => item.endpoint != body.subscription.endpoint)
	subscriptions.push(body.subscription)
}

UnsecureRoute.unsubscribe = ({ body }) => {
	subscriptions = subscriptions.filter(item => item.endpoint != body.endpoint)
}

AdminRoute.triggerNotification = async ({ body }) => {
	if subscriptions.length == 0 {
		throw new Error("No push notification subscription is registered")
	}

	const payload = JSON.stringify({
		title: body.title,
		body: body.body
	})
	await Promise.all(subscriptions.map(subscription => webPush.sendNotification(subscription, payload)))
}
