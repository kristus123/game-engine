const SpriteApiForEntity = SpriteApi(Entity)

export class Sprite extends SpriteApiForEntity {
	constructor(position, source) {
		super(position)
		this.initializeSpriteApi(source)
		this.position.width = this.width
		this.position.height = this.height
		this.collider = Position(0, 0, 0, 0)
		this.updateColliderPosition()
	}

	updateColliderPosition() {
		for const slice of this.slices {
			const position = slice.pixelPosition
			this.collider.x = this.position.x + position.x * Scale.value
			this.collider.y = this.position.y + position.y * Scale.value
			this.collider.width = position.width * Scale.value
			this.collider.height = position.height * Scale.value
			break
		}
	}

	copy() {
		return Sprite(this.position, this.source)
	}

	update() {
		this.updateColliderPosition()

		for const { layer, picture } of this.getAllStuff(this.currentFrame) {
			switch this.drawGroup(layer) {
				case "D1" {
					picture.update(this.position, D1)
				}
				case "D2" {
					picture.update(this.position, D2)
				}
				case "D3" {
					picture.update(this.position, D3)
				}
			}
		}

		this.advanceFrame()
	}
}
