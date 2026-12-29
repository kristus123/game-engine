export class CustomElementOptions {

	static async create(element, definition, setState) { // allow-null
		if A.method(definition) {
			return await definition({ html: element, setState }) ?? {}
		}

		if !definition {
			return {}
		}

		return {
			...definition,
			methods: this.bindMethods(element, definition.methods),
			state: A.method(definition.state) ? (...args) => definition.state(element, setState, ...args) : definition.state,
			onToggle: definition.onToggle ? (...args) => definition.onToggle(element, ...args) : null,
			onHoverShow: this.bindCallbackMap(element, definition.onHoverShow),
			onHoverHide: this.bindCallbackMap(element, definition.onHoverHide),
			onClick: this.bindCallbackMap(element, definition.onClick),
			onClose: this.bindCallbackMap(element, definition.onClose),
		}
	}

	static bindMethods(element, methods) { // allow-null
		if !methods {
			return methods
		}

		return Object.fromEntries(Object.entries(methods).map(([name, method]) => [
			name,
			(...args) => method(element, ...args),
		]))
	}

	static bindCallbackMap(element, callbacks) { // allow-null
		if !callbacks {
			return callbacks
		}

		return Object.fromEntries(Object.entries(callbacks).map(([name, callback]) => [
			name,
			(...args) => callback(element, ...args),
		]))
	}

}
