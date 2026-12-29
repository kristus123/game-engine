function syncPanelStyles(html) {
	const panel = html.querySelector(".panel")
	const currentStyleProperties = new Set()
	for let i = 0; i < html.style.length; i++ {
		const property = html.style[i]
		currentStyleProperties.add(property)
		panel.style.setProperty(property, html.style.getPropertyValue(property), html.style.getPropertyPriority(property))
	}

	for const property of html.copiedStyleProperties {
		if !currentStyleProperties.has(property) {
			panel.style.removeProperty(property)
		}
	}
	html.copiedStyleProperties = currentStyleProperties
}

function addListeners(html) {
	document.addEventListener("keydown", html.onKeyDown)
	html.styleObserver.observe(html, { attributes: true, attributeFilter: ["style"] })
	syncPanelStyles(html)
}

export default {
	onFirstDomAdd: ({ html }) => {
		html.copiedStyleProperties = new Set()
		html.show = () => {
			html.hidden = false
			html.querySelector(".modal-fixed-close").focus()
		}
		html.onKeyDown = e => {
			if e.key == "Escape" && !html.hidden {
				html.hidden = true
			}
		}
		html.styleObserver = new MutationObserver(() => syncPanelStyles(html))
	},
	onDomAdd: ({ html }) => {
		addListeners(html)
	},
	onDomRemove: ({ html }) => {
		document.removeEventListener("keydown", html.onKeyDown)
		html.styleObserver.disconnect()
	},
}
