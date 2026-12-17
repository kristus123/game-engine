export default {

	onFirstDomAdd: ({ html }) => {
		html.hidden = false
		html.setAttribute("popover", "manual")

		html.show = origin => {
			if origin {
				html.style.setProperty(
					"position-anchor",
					origin.style.getPropertyValue("anchor-name"),
				)
			}
			if !html.matches(":popover-open") {
				html.showPopover()
			}
		}

		html.hide = () => {
			if html.matches(":popover-open") {
				html.hidePopover()
			}
		}

	},
}
