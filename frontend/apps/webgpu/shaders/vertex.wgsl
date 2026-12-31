struct SceneUniforms {
	viewProjection: mat4x4<f32>,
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
	output.position = scene.viewProjection * vec4<f32>(position, 1.0);
	output.color = color;
	output.worldPosition = position;
	output.material = material;
	return output;
}
