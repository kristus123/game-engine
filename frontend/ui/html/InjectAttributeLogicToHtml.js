const injectedActions = new WeakMap()

function injectActionOnce(child, action, callback) {
	let actions = injectedActions.get(child)
	if actions == null {
		actions = new Set()
		injectedActions.set(child, actions)
	}
	if actions.has(action) {
		return
	}
	actions.add(action)
	child.listen("click", callback)
}

export function InjectAttributeLogicToHtml(child, methods={}, setState) {
	for const { name, value } of child.attributes {
		switch name {
			case "on-click-close-page" {
				injectActionOnce(child, "close-page", () => Page.close())
			}
			case "on-click-open-page" {
				injectActionOnce(child, "open-page", () => Page.open(value))
			}
			case "on-click-open-page-as-div-fixed" {
				injectActionOnce(child, "open-page-as-div-fixed", () => Page.openAsDivFixed(value))
			}
			case "on-click-close-overlay" {
				injectActionOnce(child, "close-overlay", () => Overlay.close(child))
			}
			case "on-click" {
				Assert.true(child.tag == "button", "on-click can only be used on button elements")
				child.listen("click", () => {
					methods[value]?.(child)
				})
			}
			case "on-hover" {
				child.listen("mouseenter", () => {
					methods[value]?.()
				})
			}
			case "on-click-set-state" {
				child.listen("click", () => {
					setState(value)
				})
			}
			case "on-enter" {
				child.onEnter(() => {
					methods[value]?.()
				})
			}
			default {
				// ignore
			}
		}
	}
}
