struct SceneUniforms {
	viewProjection: mat4x4<f32>,
	time: f32,
}

@group(0) @binding(0) var<uniform> scene: SceneUniforms;

struct VertexOutput {
	@builtin(position) position: vec4<f32>,
	@location(0) color: vec4<f32>,
	@location(2) worldPosition: vec3<f32>,
	@location(3) @interpolate(flat) material: f32,
}

@vertex
fn vertexMain(
	@location(0) position: vec3<f32>,
	@location(1) color: vec4<f32>,
	@location(2) material: f32,
) -> VertexOutput {
	var output: VertexOutput;
	var worldPosition = position;
	if (material == 3.0) {
		let phaseA = position.x * 0.2 + position.z * 0.11 + scene.time * 1.15;
		let phaseB = position.x * -0.14 + position.z * 0.24 - scene.time * 0.9;
		let phaseC = (position.x + position.z) * 0.21 + scene.time * 1.35;
		let phaseD = position.x * 0.07 - position.z * 0.33 + scene.time * 0.8;
		worldPosition.y = -1.35
			+ sin(phaseA) * 0.62
			+ cos(phaseB) * 0.4
			+ sin(phaseC) * 0.18
			+ cos(phaseD) * 0.08;
	}
	output.position = scene.viewProjection * vec4<f32>(worldPosition, 1.0);
	output.color = color;
	output.worldPosition = worldPosition;
	output.material = material;
	return output;
}
