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

	static async open(name, args=null) { // allow-null
		return this.navigation.add(async () => {
			Assert.string(name)
			Assert.true(this.components.has(name), `Unknown overlay: ${name}`)

			const component = H.create(name)
			component.args = args
			component.openArgs = args

			const layer = document.createElement("div-fixed")
			layer.setAttribute("center-content", "")
			layer.setAttribute("allow-click-through", "")
			component.style.display = "contents"
			layer.append(component)

			const overlay = { name, component, layer }
			this.openOverlays.push(overlay)

			try {
				Dom.add(layer)
				await component.whenReady()
				await component.whenLifecycleReady()
				return component
			}
			catch (error) {
				await TryOrNull(async () => await component.remove())
				await TryOrNull(async () => await component.whenLifecycleReady())
				await TryOrNull(async () => await layer.remove())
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
