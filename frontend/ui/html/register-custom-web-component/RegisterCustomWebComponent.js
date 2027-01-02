export async function RegisterCustomWebComponent(name, html, js = null) { // allow-null
	Assert.string(name)
	Assert.string(html)

	const template = CustomElementTemplate.create(html)
	let definition = null
	if js {
		const module = await import(js)
		Assert.value(module.default)
		definition = module.default
	}

	const customElementClass = CustomElementClass(name, template, definition)
	customElementClass.page = definition?.page ?? null
	customElements.define(name, customElementClass)
	return definition ?? {}
}
