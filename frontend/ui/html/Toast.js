const toastOverlay = Assert.value(document.getElementById("toastOverlay"))

function showToast(text, position=null) { // allow-null
	if toastOverlay.matches(":popover-open") {
		toastOverlay.hidePopover()
	}
	// Reopening moves the toast overlay above other browser top-layer elements.
	toastOverlay.showPopover()

	const toast = H.create("default-toast")
	toast.textContent = text
	if position {
		toast.setAttribute("at-mouse", "")
		toast.style.left = position.x + "px"
		toast.style.top = position.y + "px"
	}
	toastOverlay.append(toast)

	if position {
		toast.positionWithinScreen(position)
	}
	const onPointerMove = e => {
		const rect = toast.getBoundingClientRect()
		const hovered = e.clientX >= rect.left && e.clientX <= rect.right
			&& e.clientY >= rect.top && e.clientY <= rect.bottom
		toast.toggleAttribute("hover", hovered)
	}
	window.addEventListener("pointermove", onPointerMove)

	setTimeout(() => {
		window.removeEventListener("pointermove", onPointerMove)
		toast.playAndRemove("toastFadeAway")
	}, 1_200)
}

export function Toast(text) { // allow-null
	showToast(text)
}

Toast.mouse = text => {
	showToast(text, { x: DomMouse.x, y: DomMouse.y })
}
