const injectedPageActions = new WeakMap()

function injectPageActionOnce(child, action, callback) {
	let actions = injectedPageActions.get(child)
	if actions == null {
		actions = new Set()
		injectedPageActions.set(child, actions)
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
				injectPageActionOnce(child, "close-page", () => Page.close())
			}
			case "on-click-open-page" {
				injectPageActionOnce(child, "open-page", () => Page.open(value))
			}
			case "on-click-open-page-as-modal-fixed" {
				injectPageActionOnce(child, "open-page-as-modal-fixed", () => Page.openAsModalFixed(value))
			}
			case "on-click" {
				Assert.true(child.tag == "button", "on-click can only be used on button elements")
				child.listen("click", () => {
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
