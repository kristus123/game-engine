export function ProxyObject({ onPropertySet = () => {}, target = {}, __onGetMissing = null, ...properties } = {}) {
	for (const [property, value] of Object.entries(properties)) {
		target[property] = value
	}

	return new Proxy(target, {
		get: (obj, prop) => {
			if (!(prop in obj)) {
				if (__onGetMissing != null) {
					return __onGetMissing(prop)
				}
				return undefined
			}
			return obj[prop]
		},
		set: (obj, prop, value) => {
			obj[prop] = value
			onPropertySet(prop, value)
			return true
		},
		deleteProperty: () => {
			throw new Error("Deletion of keys is not allowed bitch")
		}
	})
}
