export class Dom {

	static overlay(e) {
		Assert.notList(e) // do Assert.htmlElement instead in the future

		e.addClass("div-fixed")

		document.body.appendChild(e)
		UserInput.raise()

		return e
	}

	static floating(e) {
		Assert.notList(e) // do Assert.htmlElement instead in the future

		e.addClass("floating") // todo this has to be outedated and not working

		document.body.appendChild(e)
		UserInput.raise()

		return e
	}

	static add(e) { // should this add itself to an overlay? i guess that would make sense. this is for easy debugging and not for proper layouts
		Assert.notList(e) // do Assert.htmlElement instead in the future

		document.body.appendChild(e)
		UserInput.raise()
		return e
	}

	static move(e) {
		Assert.notList(e) // do Assert.htmlElement instead in the future

		if e.isConnected {
			document.body.appendChild(e)
			UserInput.raise()
			return this
		}
		else {
			throw new Error("element must be added in dom before it can be moved")
		}
	}

	static remove(e) {
		Assert.notList(e) // do Assert.htmlElement instead in the future

		if e.isConnected {
			return e.remove()
		}
		else {
			throw new Error("element is not in Dom")
		}
	}

	static swapBody(elements) {
		const newBody = document.createElement("body")

		for const e of Always.list(elements) {
			newBody.append(e)
		}

		document.body.parentNode.replaceChild(newBody, document.body)
	}

}
