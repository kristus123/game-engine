export class PageAsserts {

	static init(tag, o, pages) {
		Assert.string(tag)
		Assert.true(tag.endsWith("-page"), `Page component names must end with -page: ${tag}`)

		Assert.object(o)
		Assert.bool(o.persistOnClose)
		o.assertKeyPresent("persistOnClose")

		if Object.hasOwn(o, "layout") {
			Assert.string(o.layout)
		}
		if o.onOpen != null {
			Assert.method(o.onOpen)
		}
		if o.onClose != null {
			Assert.method(o.onClose)
		}

		Assert.true(!Object.hasOwn(pages, tag))
	}

	static getPage(pages, tag) {
		Assert.string(tag)
		Assert.true(Object.hasOwn(pages, tag), `Unknown page: ${tag}`)
		return pages[tag]
	}
}
