export class PageAsserts {

	static validate(tag, o) {
		Assert.string(tag)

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
	}
}
