export class SfuWorld {
	constructor() {
		document.body.dataset.role = "user" // cool, but move somewhere where it makes sense to init it

		Diff.init()

		SfuClient.init()
		SfuRouters.init()

		const html = Dom.add(Html.test())

		SfuRouters.onRouterCreated = router => {
			if !SfuClient.isHost {
				console.log("joining since we are not host")
				SfuClient.joinRouter(router.routerId) // hack for now
			}
		}

		SfuRouters.onGuestConnection = stream => {
			console.log("Guest Cam Received")
			html.video.srcObject = stream
		}

		SfuRouters.onLocalConnection = () => {
			console.log("Local Cam Received")

			html.video.srcObject = SfuClient.videoStream.stream
		}

		SfuRouters.onLocalSetup = async () => {
			Cam.request(
				async (ok) => {
					if ok {
						await Cam.enable()
						Cam.routeTo(SfuClient.videoStream)
					}
					else {
						throw new Error("webcam permission not granted")
					}
				}
			)

			await Permission.request()
			const mic = await Mic.enable()
			mic.connect(Mix.mic.input)
			Mix.mic.routeTo(SfuClient.audioStream.destination)
			Mix.master.volume = 0
		}

		SfuRouters.onMessage = (userId, message) => {
			html.chatHistory.add(`
				<flex-h class="bgWhite" close>
					<p style="color: purple; margin-right: 10px">Other</p>
					<p>${message}</p>
				</flex-h>
			`.toHtml())
		}

		html.create.onClick(() => {
			if SfuRouters.routers.empty {
				SfuClient.createLivestream() // streamOnly == true
			}
			else {
				throw new Error("only one route for now - for testing")
			}
		})

		html.toggle.onClick(async () => {
			await SfuClient.toggleVideo()
		})

		html.message.onEnter(() => {
			html.chatHistory.add(`
				<flex-h class="bgWhite" close>
					<p style="color: green; margin-right: 10px">Me</p>
					<p>${html.message.value}</p>
				</flex-h>
			`.toHtml())
			SfuClient.sendToEveryone({ message: html.message.value })
			html.message.clear()
		})
	}

	update() {
		SfuClient.videoStream.update()
	}
}
