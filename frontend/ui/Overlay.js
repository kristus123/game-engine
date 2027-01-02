export class Overlay {

	static openOverlays = []

	static navigation = PromiseQueue()

	static open(target, args=null, position="overlay-mid") { // allow-null
		return this.navigation.add(async () => {
			const component = typeof target == "string" ? H.create(target) : target
			const name = typeof target == "string" ? target : component.localName

			const layer = H.create("div-fixed", {
				attributes: [position, "allow-click-through"],
			})

			component.args = args
			component.openArgs = args
			if component.localName.includes("-") {
				component.style.display = "contents"
			}
			layer.append(component)

			const overlay = { name, component, layer }
			this.openOverlays.push(overlay)

			try {
				Dom.add(layer, document.getElementById("overlays"))
				await component.whenReady?.()
				await component.whenLifecycleReady?.()
				return component
			}
			catch (error) {
				await TryOrNull(() => component.remove())
				await TryOrNull(() => component.whenLifecycleReady?.())
				await TryOrNull(() => layer.remove())
				const index = this.openOverlays.indexOf(overlay)
				if index >= 0 {
					this.openOverlays.splice(index, 1)
				}
				throw error
			}
		})
	}

	static openTopLeft(target, args=null) { // allow-null
		return this.open(target, args, "overlay-top-left")
	}

	static openTop(target, args=null) { // allow-null
		return this.open(target, args, "overlay-top")
	}

	static openTopRight(target, args=null) { // allow-null
		return this.open(target, args, "overlay-top-right")
	}

	static openLeft(target, args=null) { // allow-null
		return this.open(target, args, "overlay-left")
	}

	static openMid(target, args=null) { // allow-null
		return this.open(target, args, "overlay-mid")
	}

	static openRight(target, args=null) { // allow-null
		return this.open(target, args, "overlay-right")
	}

	static openBotLeft(target, args=null) { // allow-null
		return this.open(target, args, "overlay-bot-left")
	}

	static openBot(target, args=null) { // allow-null
		return this.open(target, args, "overlay-bot")
	}

	static openBotRight(target, args=null) { // allow-null
		return this.open(target, args, "overlay-bot-right")
	}

	static async close(element=null) { // allow-null
		return this.navigation.add(async () => {
			let index = this.openOverlays.length - 1
			if element != null {
				index = -1
				for let i = this.openOverlays.length - 1; i >= 0; i-- {
					const component = this.openOverlays[i].component
					if component == element || component.contains(element) {
						index = i
						break
					}
				}
			}

			Assert.true(index >= 0, element == null ? "no overlay is open" : "element is not inside an open overlay")
			const overlay = this.openOverlays[index]
			await overlay.component.remove()
			await overlay.component.whenLifecycleReady?.()
			await overlay.layer.remove()
			this.openOverlays.splice(index, 1)
		})
	}

}
