export default {
	page: {
		persistOnClose: true,
		layout: "pretty-layout",
		onOpen: ({ html }) => html.play("pageEnterLeft"),
		onClose: ({ html }) => html.play("pageExitLeft"),
	},
	methods: {
		openModalDemo: (html) => {
			const modal = Assert.value(html.modal)
			modal.show()
		},
		chopWood: () => {
			G.chopWood()
		},
		huntFood: () => {
			Page.open("viking-page")
		},
	},
}
