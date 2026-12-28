export default {
	onFirstDomAdd: ({ html }) => {
		const attributes = [
			["x", "--x"],
			["y", "--y"],
		]

		for const [attribute, property] of attributes {
			if html.hasAttribute(attribute) {
				html.style.setProperty(property, html.getAttribute(attribute))
			}
		}
	},
}
