struct VertexOutput {
	@builtin(position) position: vec4<f32>,
	@location(0) color: vec4<f32>,
	@location(2) worldPosition: vec3<f32>,
	@location(3) @interpolate(flat) material: f32,
}
@group(0) @binding(1) var grassAlbedo: texture_2d<f32>;
@group(0) @binding(2) var grassSampler: sampler;

@fragment
fn fragmentMain(input: VertexOutput) -> @location(0) vec4<f32> {
	let groundUv = input.worldPosition.xz / 2.0;
	let groundAlbedo = textureSample(grassAlbedo, grassSampler, groundUv).rgb;
	var surfaceColor = input.color.rgb;
	if (input.material == 1.0) {
		surfaceColor = groundAlbedo;
	}
	return vec4<f32>(surfaceColor, input.color.a);
}
