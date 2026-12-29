export async function CustomElementSetup(element, template, definition) { // allow-null
	const assignedNodesBySlot = CustomElementTemplate.addTo(element, template)
	const setState = CustomElementHelper.createSetState(element)
	CustomElementHelper.exposeChildElements(element)

	const childSetupPromises = [...element.querySelectorAll("*")]
		.filter(child => A.method(child.whenReady))
		.map(child => child.whenReady())
	await Promise.all(childSetupPromises)
	CustomElementHelper.exposeChildElements(element)

	const options = await CustomElementOptions.create(element, definition, setState)
	element._onFirstDomAdd = options.onFirstDomAdd
	element._onDomAdd = options.onDomAdd
	element._onDomRemove = options.onDomRemove

	element.walk(child => {
		InjectAttributeLogicToHtml(child, options.methods, setState)
	})
	CustomElementTemplate.projectSlots(element, assignedNodesBySlot, options, setState)
	CustomElementHelper.exposeChildElements(element)

	if A.string(options.state) {
		setState(options.state)
	}
	else if A.method(options.state) {
		setState(Assert.string(await options.state()))
	}
	else if A.value(options.state) {
		throw new Error("unsupported state value")
	}

	return options
}
