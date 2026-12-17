const toastOverlay = Assert.value(document.getElementById("toastOverlay"))

function showToast(text, position=null) { // allow-null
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

	setTimeout(() => {
		toast.playAndRemove("toastFadeAway")
	}, 1_200)
}

export function Toast(text) { // allow-null
	showToast(text)
}

Toast.mouse = text => {
	showToast(text, { x: DomMouse.x, y: DomMouse.y })
}
