const advisors = [
	{ name: "Eira", image: "wise" },
	{ name: "Liv", image: "girl" },
	{ name: "Runa", image: "angry" },
	{ name: "Mikkel", image: "hippy" },
	{ name: "Jarle", image: "painting" },
]

export default ({ html }) => {
	const chosen = Promise.withResolvers()
	html.chosen = chosen.promise
	html.resolveChosen = chosen.resolve
	html.rejectChosen = chosen.reject

	return {
		onFirstDomAdd: () => {
			html.cancel.onClick(() => {
				html.remove()
				html.rejectChosen(new Error("No advisor was selected"))
			})

			for const advisor of advisors {
				const button = html.advisorTemplate.cloneTemplate({
					slots: {
						img: Png[advisor.image],
						name: advisor.name,
					},
				})

				button.onClick(() => {
					html.remove()
					html.resolveChosen(advisor)
				})

				html.advisors.add(button)
			}
		},

		onDomAdd: () => {
			html.modal.show()
		},
	}
}
