export class CanvasGame {

	constructor(options = {}) {
		const player = Player(Position(0, 0))

		Controller.control(player)
		Camera.follow(player.position)

		Mix.fx.play(Mp3.sami_chill)

		const world = Sprite.world(Position(0, 0)).changeColors({
			"171,161,92,255": "255,255,255,255",
		}).setPixel(Position(2, 0, 1, 1))


		const h1 = `
			<div-fixed center-children>
				<div style="width: 200px; backdrop-filter: blur(19px); background: black">
					<h1>hei</h1>
				</div>
			</div-fixed>
		`.toHtml().css("color:white")

		const objects = Objects([
			this.sine = Sine(0.1, 0.25, 1),
			// this.rotationSine = Sine(-30, 30, 1),
			PopOver(h1, () => {
				if Keyboard.w {
					return true
				}
			}),
			player,
			world,
			// Snow(player.position),
		])

		let x = 0
		let y = 0
		world.setPixel(Position(x++, y++))

		MainCanvas.init({
			update: () => {
				Camera.zoom = this.sine.value
				// Camera.rotationDegrees = this.rotationSine.value

				objects.update()
				const mousePixelPosition = Position(
					Math.floor((player.position.center.x - world.position.x) / Scale.value),
					Math.floor((player.position.center.y - world.position.y) / Scale.value)
				)

				for const layer of world.spriteLayersInGroup("D3") {
					if layer.visible && layer.picture {
						layer.picture.setPixel(Random.direction(mousePixelPosition, 5), 171, 161, 92)
					}
				}

			},
		})

		MainCanvas.add()
		Dom.add(h1)
	}

}
