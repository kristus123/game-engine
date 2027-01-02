function _HtmlElement(type, className="na") {
	const e = document.createElement(type)
	e.setAttribute("class", className)
	return e
}

export class H {

	static Canvas(width=300, height=150) {
		const canvas = document.createElement("canvas")
		canvas.width = width
		canvas.height = height

		return { canvas, ctx: canvas.getContext("2d") }
	}

	static select(options, onChange) {
		const select = document.createElement("select")

		for const { text, value } of options {
			select.append(this.option(text, value))
		}

		select.addEventListener("change", e => {
			onChange(e.target.value)
		})

		return select
	}

	static option(text, value) {
		const o = document.createElement("option")

		o.textContent = text
		o.value = value

		return o
	}

	static emptyOption(text="") {
		const o = document.createElement("option")

		o.value = ""
		o.textContent = text
		o.disabled = true
		o.selected = true

		return o
	}

	static CanvasWithStream(width=300, height=150, frameRate=30) {
		const { canvas, ctx } = this.Canvas(width, height)
		const canvasStream = canvas.captureStream(frameRate)

		return { canvas, canvasStream, ctx }
	}

	static create(name, { attributes=[], slots={}, data={}, onClick=() => {} } = {}) {
		const e = document.createElement(name)

		e.onClick(() => {
			onClick(e)
		})

		const attributeEntries = Array.isArray(attributes)
			? attributes.map(attribute => [attribute, ""])
			: Object.entries(attributes)
		for const [key, value] of attributeEntries {
			e.setAttribute(key, value)
		}

		slots.forEach((key, value) => {
			e.setAttribute("slot-" + key, value)
		})

		data.forEach((key, value) => {
			e.data[key] = value
		})

		return e
	}

	static img(src) {
		const v = _HtmlElement("img")

		v.src = src

		return v
	}

	static _video() {
		const v = _HtmlElement("video")

		v.muted = true
		v.autoplay = true
		v.playsInline = true

		return v
	}

	static div(...children) {
		const div = _HtmlElement("div")
		div.append(...children)
		return div
	}

	static video(src) {
		const v = this._video()

		v.src = src
		v.controls = true

		return v
	}

	static localStreamVideo(stream) {
		return this.mediastreamVideo(stream)
	}

	static mediastreamVideo(stream = null) { // allow-null
		const v = this._video()

		v.srcObject = stream
		v.controls = false

		return v
	}

	static hlsVideo({ autoplay=true, muted=true, controls=false, playsInline=true, listeners={} } = {}) {
		const v = _HtmlElement("video")

		v.autoplay = autoplay
		v.muted = muted
		v.controls = controls
		v.playsInline = playsInline

		for const [eventName, listener] of Object.entries(listeners) {
			v.addEventListener(eventName, listener)
		}

		return v
	}

	static dialog(children=[]) {

		const div = _HtmlElement("div")
		for const c of Always.list(children) {
			div.appendChild(c)
		}

		const d = _HtmlElement("dialog")
		d.appendChild(div)

		d.addEventListener("click", e => {
			if e.target == d {
				d.close() // close modal if clicking outside of it
			}
		})

		d.showModal()
		// make it use show() and hide()

		return d
	}

	static slider(min=1, max=100) {
		const s = _HtmlElement("input")

		s.type = "range"
		s.min = min
		s.max = max
		s.value = 0
		s.step=1

		return s
	}

	static checkbox() {
		const checkbox = _HtmlElement("input")
		checkbox.type = "checkbox"

		return checkbox
	}

	static radio({ data={}, name, value, text="", checked=false, onChange=() => {}, onSelect=() => {}, onDeselect=() => {} } = {}) {
		const label = document.createElement("label")
		const radio = _HtmlElement("input")
		radio.type = "radio"
		radio.name = name
		radio.value = value
		radio.checked = checked
		Object.assign(radio.dataset, data)
		radio.addEventListener("change", () => {
			onChange(radio)
			if radio.checked {
				onSelect(radio)
			}
			else {
				onDeselect(radio)
			}
		})
		label.input = radio
		label.append(radio, document.createTextNode(text))

		return label
	}

	static span(text="", className="na") {
		const span = _HtmlElement("span", className)
		span.textContent = text

		return span
	}

	static input(placeholder="placeholder", onEnter=(value) => {}) {
		const i = _HtmlElement("input")
		i.type = "text"
		i.placeholder = placeholder

		i.listen("focus", () => {
			UserInput.disabled = true
		})

		i.listen("blur", () => {
			UserInput.disabled = false
		})

		i.listen("keydown", (e) => {
			if e.key == "Enter" {
				onEnter(i.value)
			}
		})

		return i
	}

	static p(text, className="na") {
		const p = _HtmlElement("p", className)
		p.innerHTML = text

		return p
	}

	static h1(text, className="na") {
		const p = _HtmlElement("h1", className)
		p.innerHTML = text

		return p
	}

	static button(text, onClick = b => {}) {
		const button = _HtmlElement("button", "button")
		button.textContent = text

		button.onClick(() => {
			onClick(button)
		})

		return button
	}

}
