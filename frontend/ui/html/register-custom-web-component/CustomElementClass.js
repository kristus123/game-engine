export function CustomElementClass(name, template, definition) { // allow-null
	return class extends HTMLElement {
		_setupPromise = null
		_lifecyclePromise = PromiseQueue()

		_onDomAdd = null
		_onFirstDomAdd = null
		_onDomRemove = null
		_domRemoveCallbacks = []
		_didRunDomRemove = false
		_didFirstDomAdd = false

		constructor() {
			super()
			CustomElementOptions.initializeFields(this, CustomElementOptions.fieldsForConstructor(definition))
		}

		whenReady() {
			return this._setupPromise
		}

		async whenLifecycleReady() {
			await this._setupPromise
			await this._lifecyclePromise.promise
		}

		async onRemove() {
			await this._lifecyclePromise.add(async () => {
				await this._setupPromise?.catch(() => {})
				await this._runDomRemoveOnce()
			})
		}

		async _runDomRemoveOnce() {
			if this._didRunDomRemove {
				return
			}

			this._didRunDomRemove = true
			try {
				await this._runDomRemove()
			}
			catch (error) {
				this._didRunDomRemove = false
				throw error
			}
		}

		async _runDomRemove() {
			try {
				await this._onDomRemove?.({ html: this, fields: this.fields, args: this.args ?? null })
			}
			finally {
				const callbacks = this._domRemoveCallbacks.reverse()
				this._domRemoveCallbacks = []
				for const callback of callbacks {
					await callback()
				}
			}
		}

		async connectedCallback() { // triggered when added to dom
			if name.endsWith("-page") {
				this.classList.add("page-host")
			}

			this._setupPromise ??= CustomElementSetup(this, template, definition)
			await this._setupPromise
			await this._lifecyclePromise.add(async () => {
				if this.isConnected {
					if !this._didFirstDomAdd {
						this._didFirstDomAdd = true
						await this._onFirstDomAdd?.({ html: this, fields: this.fields, args: this.args ?? null })
					}
					if !this.isConnected {
						return
					}
					await this._onDomAdd?.({
						html: this,
						fields: this.fields,
						args: this.args ?? null,
						onDomRemove: callback => {
							if !A.method(callback) {
								throw new Error("onDomRemove callback must be a function")
							}
							this._domRemoveCallbacks.push(callback)
						},
					})
				}
			})
		}

		async disconnectedCallback() { // triggered when removed from dom
			await this._lifecyclePromise.add(async () => {
				await this._setupPromise
				try {
					await this._runDomRemoveOnce()
				}
				finally {
					this._didRunDomRemove = false
				}
			})
		}
	}
}
