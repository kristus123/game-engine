export function PictureAndSoundQuiz() {
	const words = SamiAnki.getWordsToPractice(3)
	const question = Random.choice(words)

	return {
		words,
		question,
		answer: choice => choice.name == question.name,
	}
}
