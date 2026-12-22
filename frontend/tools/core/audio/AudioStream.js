export class AudioStream {
	constructor() {
		this.destination = SoundContext.context.createMediaStreamDestination()
	}

	get stream() {
		return this.destination.stream
	}
}
