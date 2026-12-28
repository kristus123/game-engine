export class PromiseQueue {

	constructor(tasks=[]) {
		this.tasks = []
		this.startTasks = tasks
		this.running = false
		this.count = 0
	}

	async start() {
		const results = await Promise.allSettled(this.startTasks)
		const failedTask = results.find(result => result.status == "rejected")
		if failedTask {
			throw failedTask.reason
		}

		return results.map(result => result.value)
	}

	get empty() {
		return this.count == 0
	}

	add(callback) {
		return this._add(callback, false)
	}

	addFirst(callback) {
		return this._add(callback, true)
	}

	addIfNothingIsQueued(callback) {
		if !this.empty {
			return Promise.resolve(false)
		}

		return this.add(async () => {
			await callback()
			return true
		})
	}

	_add(callback, first) {
		this.count++

		let resolveResult
		let rejectResult
		const result = new Promise((resolve, reject) => {
			resolveResult = resolve
			rejectResult = reject
		})

		const task = {
			queued: true,
			run: async () => {
				task.queued = false
				try {
					resolveResult(await callback())
				}
				catch (error) {
					rejectResult(error)
				}
				finally {
					this.count--
				}
			},
			cancel: () => {
				if (task.queued) {
					task.queued = false
					this.count--
					resolveResult(undefined)
				}
			},
		}

		if (first) {
			this.tasks.unshift(task)
		}
		else {
			this.tasks.push(task)
		}

		this._runNext()

		return result
	}

	clear() {
		for const task of this.tasks {
			task.cancel()
		}

		this.tasks.length = 0
		return this
	}

	_runNext() {
		if (this.running || this.tasks.empty) {
			return
		}

		this.running = true
		const task = this.tasks.shift()
		task.run().finally(() => {
			this.running = false
			this._runNext()
		})
	}
}
