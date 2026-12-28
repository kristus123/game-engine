export default {
	page: {
		persistOnClose: false,
	},
	onDomAdd: ({ html }) => {
	},
	onDomRemove: ({ html }) => {
		Page.go("hub-page")
	},
}
