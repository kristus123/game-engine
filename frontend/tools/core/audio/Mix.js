export class Mix {

	static master = AudioTrack("master")
	static fx = AudioTrack("fx")
	static mic = AudioTrack("mic")
	static voices = AudioTrack("voices")
	static backgroundMusic = AudioTrack("backgroundMusic")

	static {
		Mix.fx
			.apply(Vst.reverb({ decay: 1.2 }))
			.routeTo(Mix.master.inputGain)

		Mix.voices.routeTo(Mix.master.inputGain)

		Mix.master.routeTo(SoundContext.destination)

		Mix.backgroundMusic.gain = 0.2
		Mix.backgroundMusic.routeTo(Mix.master.inputGain)
	}
}
