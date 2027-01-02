export class PageTransition {

	static prepare(html) { // allow-null
		if html != null {
			html.classList.add("pageTransitionPending")
		}
	}

	static cancel(html) { // allow-null
		if html != null {
			html.classList.remove("pageTransitionPending")
		}
	}

	static async open(newHtml, oldLayout, newLayout) { // allow-null
		if (newHtml.querySelector("modal-fixed")) {
			this.cancel(newHtml)
			if (oldLayout != newLayout) {
				this.cancel(newLayout)
			}
			return
		}

		await this._transition(null, newHtml, oldLayout, newLayout, "Left", "Right")
	}

	static async close(oldHtml, newHtml, oldLayout, newLayout) { // allow-null
		const modal = oldHtml.querySelector("modal-fixed")
		if (modal) {
			await Promise.all([
				this._play(modal.querySelector(".backdrop"), "modal-fixed-backdrop-exit", { persist: true }),
				this._play(modal.querySelector(".panel"), "modal-fixed-exit", { persist: true }),
			])
			return
		}

		await this._transition(oldHtml, newHtml, oldLayout, newLayout, "Right", "Left", true)
	}

	static async _transition(oldHtml, newHtml, oldLayout, newLayout, exitDirection, enterDirection, revealUnderlying=false) { // allow-null
		const layoutChanged = oldLayout != newLayout
		const outgoing = []
		if oldHtml != null {
			if layoutChanged {
				outgoing.push({ html: oldLayout, animation: "fancyLayoutExit" })
			}
			else {
				outgoing.push({ html: oldHtml, animation: `fancyPageExit${exitDirection}` })
			}
		}

		if newHtml != null && !revealUnderlying {
			this.prepare(newHtml)
			if layoutChanged {
				this.prepare(newLayout)
			}
		}

		let incoming
		const startIncoming = () => {
			if incoming != null {
				return
			}

			if revealUnderlying {
				incoming = Promise.resolve()
				return
			}

			this.cancel(newHtml)
			if layoutChanged {
				this.cancel(newLayout)
			}
			incoming = this._animateIncoming(newHtml, newLayout, layoutChanged, enterDirection)
			incoming.catch(() => {})
		}

		try {
			if newHtml == null {
				await Promise.all(outgoing.map(({ html, animation }) => this._play(html, animation, { persist: true })))
				return
			}

			const outgoingAnimations = outgoing.map(({ html, animation }) => this._play(html, animation, {
				persist: true,
				onHalf: startIncoming,
			}))
			if outgoingAnimations.length == 0 {
				startIncoming()
			}
			await Promise.all(outgoingAnimations)
			startIncoming()
			await incoming
		}
		finally {
			for const { html, animation } of outgoing {
				html.classList.remove(animation)
			}
			if newHtml != null {
				this.cancel(newHtml)
				if layoutChanged {
					this.cancel(newLayout)
				}
			}
		}
	}

	static async _animateIncoming(html, layout, layoutChanged, direction) {
		const animations = [this._play(html, `fancyPageEnter${direction}`)]
		if layoutChanged {
			animations.push(this._play(layout, "fancyLayoutEnter"))
		}
		await Promise.all(animations)
	}

	static _play(html, animation, options={}) {
		return HTMLElement.prototype.play.call(html, animation, options)
	}

}
