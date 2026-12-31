export class Overlay {

	static components = new Set()

	static openOverlays = []

	static navigation = PromiseQueue()

	static init(name) {
		Assert.string(name)
		Assert.true(name.endsWith("-overlay"), `Overlay component names must end with -overlay: ${name}`)
		Assert.false(this.components.has(name), `Overlay component already initialized: ${name}`)
		this.components.add(name)
	}

	static openTopLeft(name, args=null) { // allow-null
		return this._open(name, args, "overlay-top-left")
	}

	static openTop(name, args=null) { // allow-null
		return this._open(name, args, "overlay-top")
	}

	static openTopRight(name, args=null) { // allow-null
		return this._open(name, args, "overlay-top-right")
	}

	static openLeft(name, args=null) { // allow-null
		return this._open(name, args, "overlay-left")
	}

	static openMid(name, args=null) { // allow-null
		return this._open(name, args, "overlay-mid")
	}

	static openRight(name, args=null) { // allow-null
		return this._open(name, args, "overlay-right")
	}

	static openBotLeft(name, args=null) { // allow-null
		return this._open(name, args, "overlay-bot-left")
	}

	static openBot(name, args=null) { // allow-null
		return this._open(name, args, "overlay-bot")
	}

	static openBotRight(name, args=null) { // allow-null
		return this._open(name, args, "overlay-bot-right")
	}

	static async _open(name, args, position) { // allow-null
		return this.navigation.add(async () => {
			Assert.string(name)
			Assert.true(this.components.has(name), `Unknown overlay: ${name}`)

			const layer = H.create("div-fixed", {
				attributes: [position, "allow-click-through"],
			})

			const component = H.create(name)
			component.args = args
			component.openArgs = args
			component.style.display = "contents"
			layer.append(component)

			const overlay = { name, component, layer }
			this.openOverlays.push(overlay)

			try {
				Dom.add(layer, document.getElementById("overlays"))
				await component.whenReady()
				await component.whenLifecycleReady()
				return component
			}
			catch (error) {
				await TryOrNull(() => component.remove())
				await TryOrNull(() => component.whenLifecycleReady())
				await TryOrNull(() => layer.remove())
				const index = this.openOverlays.indexOf(overlay)
				if index >= 0 {
					this.openOverlays.splice(index, 1)
				}
				throw error
			}
		})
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
			await overlay.component.whenLifecycleReady()
			await overlay.layer.remove()
			this.openOverlays.splice(index, 1)
		})
	}

}
