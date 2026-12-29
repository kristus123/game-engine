export class CustomElementHelper {

	static createSetState(element) {
		return newState => {
			Assert.value(newState)
			element.walk(child => {
				const showIf = child.getAttribute("show-if-state")
				if showIf {
					child.toggleAttribute("hidden", showIf != newState)
				}
			})
			return newState
		}
	}

	static exposeChildElements(element) {
		element.walk(child => {
			// HTMLElement.slot is a string attribute, so expose slot nodes as slotElement.
			const propertyName = child.tag == "slot" ? "slotElement" : child.tag
			element[propertyName] = child
			if child.hasAttribute("id") {
				const id = child.getAttribute("id")
				if id in element && element[id] != child {
					throw new Error(`Cannot expose id "${id}" on <${element.tag}>: the property already exists`)
				}
				element[id] = child
			}
		})
	}

}
