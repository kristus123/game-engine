export class Layout {
	static references = {}
	static pageSlots = {}
	static defaultKey = Symbol("default layout")

	static init(name=null) { // allow-null
		const isDefault = name == null
		if !isDefault {
			Assert.string(name)
			Assert.value(customElements.get(name), `layout is not a registered custom element: ${name}`)
		}

		const key = isDefault ? this.defaultKey : name
		if (this.references[key]) {
			return this.references[key]
		}

		if !isDefault {
			const alias = name.split("-")[0]
			Object.defineProperty(this, alias, {
				configurable: true,
				get: () => Assert.value(this.references[name], `layout is not created: ${name}`),
			})
		}

		const layout = H.create(isDefault ? "default-page-layout" : name)
		layout.classList.add("page-layout")
		if isDefault {
			layout.classList.add("page-layout-default")
		}
		const pageSlot = document.createComment("layout page")
		layout.append(pageSlot)
		this.references[key] = layout
		this.pageSlots[key] = pageSlot

		return layout
	}

	static attach(name, page) { // allow-null
		const key = name ?? this.defaultKey
		this.pageSlots[key].before(page)
	}
}
