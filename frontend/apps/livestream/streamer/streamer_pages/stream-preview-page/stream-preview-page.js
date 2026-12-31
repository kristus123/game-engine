export default {
	page: {
		persistOnClose: false,
		onOpen: async ({ html }) => {
			await html.viewerPage.whenLifecycleReady()
			const viewerOptions = await html.viewerPage.whenReady()
			viewerOptions.methods.activate()
		},
		onClose: async ({ html }) => {
			await html.viewerPage.whenLifecycleReady()
			const viewerOptions = await html.viewerPage.whenReady()
			viewerOptions.methods.deactivate()
		},
	},
	onFirstDomAdd: ({ html }) => {
		html.viewerPage = H.create("viewer-page")
		html.viewer.add(html.viewerPage)
	},
}
