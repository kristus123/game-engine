export class CustomElementTemplate {

	static create(html) {
		const template = document.createElement("template")
		template.content.append(...new DOMParser().parseFromString(html, "text/html").body.children)
		return template
	}

	static addTo(element, template) {
		const assignedNodesBySlot = {}
		for const child of [...element.childNodes] {
			let slotName = ""
			if child.nodeType == Node.ELEMENT_NODE {
				if child.tagName == "SLOT" {
					slotName = child.getAttribute("name") ?? ""
				}
				else {
					slotName = child.getAttribute("slot") ?? ""
				}
			}
			assignedNodesBySlot[slotName] ??= []
			assignedNodesBySlot[slotName].push(child)
		}

		const content = template.content.cloneNode(true)
		for const child of [content.firstElementChild, ...content.querySelectorAll("*")] {
			for const attribute of [...child.attributes] {
				if attribute.value.startsWith("slot-") {
					const slotName = attribute.value.slice("slot-".length)
					const slotValue = element.getAttribute("slot-" + slotName)
					if slotValue != null {
						child.setAttribute(attribute.name, slotValue)
					}
				}
			}
		}

		element.replaceChildren(content)
		return assignedNodesBySlot
	}

	static projectSlots(element, assignedNodesBySlot, options, setState) {
		for const actualSlot of element.querySelectorAll("slot") {
			const slotName = actualSlot.getAttribute("name") ?? ""
			const assignedNodes = assignedNodesBySlot[slotName]
			if assignedNodes?.length > 0 {
				actualSlot.replaceWith(...assignedNodes)
				for const node of assignedNodes {
					if node.nodeType == Node.ELEMENT_NODE {
						node.walk(child => {
							InjectAttributeLogicToHtml(child, options.methods, setState)
						})
					}
				}
				delete assignedNodesBySlot[slotName]
				continue
			}

			for const { name, value } of element.attributes {
				if name == "slot-" + slotName {
					actualSlot.replaceWith(document.createTextNode(value))
					break
				}
			}
		}
	}

}
