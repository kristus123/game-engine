export class PromiseQueue {

	constructor() {
		this.promise = Promise.resolve()
		this._count = 0
	}

	get empty() {
		return this._count == 0
	}

	add(callback) {
		this._count++
		const result = this.promise.then(callback).finally(() => {
			this._count--
		})
		this.promise = result.catch(() => {})
		return result
	}

	addIfNothingIsQueued(callback) {
		if !this.empty {
			return Promise.resolve(false)
		}

		return this.add(callback).then(() => true)
	}
}
