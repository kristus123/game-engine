export function PlayRandomSuccessAnimation(element) {
	return element.play(Random.choice(["jump", "pageEnterLeft", "pageEnterRight"]))
}
