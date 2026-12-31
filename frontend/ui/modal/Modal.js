export class Modal {

	static components = new Set()

	static openModals = []

	static navigation = PromiseQueue()

	static init(name) {
		Assert.string(name)
		Assert.true(name.endsWith("-modal"), `Modal component names must end with -modal: ${name}`)
		Assert.false(this.components.has(name), `Modal component already initialized: ${name}`)
		this.components.add(name)
	}

	static async open(name, args=null) { // allow-null
		return this._open(name, args)
	}

	static async openAndAwaitClose(name, args=null) { // allow-null
		const closeWaiter = this._createCloseWaiter()
		await this._open(name, args, closeWaiter)
		return (await closeWaiter.promise).result
	}

	static _createCloseWaiter() {
		let resolve
		let reject
		const promise = new Promise((resolvePromise, rejectPromise) => {
			resolve = result => resolvePromise({ result })
			reject = rejectPromise
		})
		promise.catch(() => {})
		return { promise, resolve, reject }
	}

	static async _open(name, args=null, closeWaiter=null) { // allow-null
		return this.navigation.add(async () => {
			Assert.string(name)
			Assert.true(this.components.has(name), `Unknown modal: ${name}`)

			const layer = H.create("div-fixed")
			layer.classList.add("modal-layer")
			const component = H.create(name)
			component.args = args
			component.openArgs = args
			layer.append(component)

			const modal = { name, component, layer, closeWaiter }
			this.openModals.push(modal)

			try {
				Dom.add(layer, document.getElementById("modals"))
				await component.whenReady()
				await component.whenLifecycleReady()
				return component
			}
			catch (error) {
				await TryOrNull(() => component.remove())
				await TryOrNull(() => component.whenLifecycleReady())
				await TryOrNull(() => layer.remove())
				const index = this.openModals.indexOf(modal)
				if index >= 0 {
					this.openModals.splice(index, 1)
				}
				closeWaiter?.reject(error)
				throw error
			}
		})
	}

	static async close(result=undefined) { // allow-null
		return this.navigation.add(async () => {
			Assert.true(this.openModals.notEmpty, "no modal is open")
			const modal = this.openModals.last

			try {
				await modal.component.remove()
				await modal.component.whenLifecycleReady()
				await modal.layer.remove()
				this.openModals.pop()
				modal.closeWaiter?.resolve(result)
			}
			catch (error) {
				modal.closeWaiter?.reject(error)
				throw error
			}
		})
	}

}
