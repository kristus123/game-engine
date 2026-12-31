export default {
	page: {
		persistOnClose: true,
		layout: "pretty-layout",
		onOpen: async ({ html }) => {
			await Sim.click(html.frostholm)
		},
	},
	methods: {
	},
}
