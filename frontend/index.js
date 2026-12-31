let lastRatio = devicePixelRatio

setInterval(() => {
	if devicePixelRatio != lastRatio {
		lastRatio = devicePixelRatio
		console.log(devicePixelRatio)
	}
}, 250)

const backendId = LocalValue("backendId", -1)

SocketClient.onServerMessage("HOT_RELOAD_BACKEND_ID", ({ data }) => {
	if backendId.value == -1 {
		backendId.value = data.backendId
		return
	}

	if backendId.value != data.backendId {
		backendId.value = data.backendId
		const message = H.p("RELOADING")
		message.style.cssText = "color:white; font-size:150px;"
		Dom.overlay(message)
		location.reload()
	}
})

// await ServiceWorker.init()
ServiceWorker.unregister()

// Right click menu
document.addEventListener("contextmenu", e => e.preventDefault())

InjectGlobalAttributeLogicToHtml()

await Promise.all([
	(async () => {
		const components = await Promise.all(AssetPaths.htmlComponent
			.map(async c => ({
				name: c.name,
				component: await RegisterCustomWebComponent(c.name, c.content, c.js),
			}))
		)

		for const { name, component } of components {
			if name.endsWith("-page") {
				Assert.value(component.page, "you need to include page: {} in the default export of " + name)
				Page.init(name, component.page)
			}
			else if name.endsWith("-overlay") {
				Overlay.init(name)
			}
			else if name.endsWith("-modal") {
				Modal.init(name)
			}
		}
	})(),
	Font.load("VT323", "https://fonts.gstatic.com/s/vt323/v17/pxiKyp0ihIEF2isQFJXUdVNF.woff2"),
	Css.use("/swag.css"),
	Retry(100, async i => {
		document.getElementById("loadingText").content = i + " attempts at setting up token and socket connection"

		await Network.httpCheck()
		await Token.init()

		Log.sendConsoleToServer()

		return SocketClient.connect()
	}),

	// these are MainCanvas and CanvasGame assets
	Promise.all(AssetPaths.aseprite.map(LoadAsepriteAssets)),
	LoadAllAudio(AssetPaths.audio),
	LoadAllImages(AssetPaths.image),
	// await LoadPersistedJson()
	// these are MainCanvas and CanvasGame assets
])

Ableton._init() // ok solution for now - these are coupled
SamiDictionary._init() // ok solution for now - these are coupled

document.getElementById("initialSpin").remove()
Font.use("VT323")

for const id of ["pages", "overlays", "modals"] {
	const layerContainer = document.createElement("div-fixed")
	layerContainer.id = id
	layerContainer.classList.add("layer-container")
	document.body.append(layerContainer)
}

// CanvasGame()

if Url.pageTag != "" {
	await Page.go(Url.pageTag)
}
else {
	BabyGame()
}


// switch Netlify.name {
// 	case "romskip-streamer" {
// 		await Page.open("streamer-page")
// 	}
// 	case "romskip" {
// 		await Page.open("viewer-page")
// 	}
// 	case "samisk-demo" {
// 		await Page.open("start-page")
// 	}
// 	case "kristian-translate" {
// 		await Page.open("translate-page")
// 	}
// 	default {
// 		await Page.open("streamer-page")
// 	}
// }
