export class CustomElementOptions {

	static initializeFields(element, fields) { // allow-null
		if !fields {
			return
		}

		const values = A.method(fields) ? fields() : fields
		Assert.false(A.promise(values), "Component fields must be created synchronously")
		Assert.object(values)
		element.fields = values
		for const [name, value] of Object.entries(values) {
			if name != "fields" && !(name in element) {
				element[name] = value
			}
		}
	}

	static fieldsForConstructor(definition) { // allow-null
		return A.method(definition) ? definition.createFields : definition?.fields
	}

	static async create(element, definition, setState) { // allow-null
		if A.method(definition) {
			const options = await definition({ html: element, setState }) ?? {}
			this.initializeFields(element, options.fields)
			return options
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
