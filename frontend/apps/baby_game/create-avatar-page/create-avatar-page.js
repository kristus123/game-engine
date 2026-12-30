export default {
	page: {
		persistOnClose: false,
	},
	onFirstDomAdd: ({ html }) => {
		html.background.style.backgroundColor = "#b9e7ff"
	},
	methods: {
		setBackgroundColor: (html, button) => {
			html.background.style.backgroundColor = button.getAttribute("data-color")
		},
		selectSticker: (html, button) => {
			for const sticker of html.querySelectorAll(".sticker-options button") {
				sticker.classList.remove("selected")
			}
			button.classList.add("selected")
			html.icon.content = button.textContent.trim()
		},
	},
}
