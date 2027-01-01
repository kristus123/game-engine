struct VertexOutput {
	@builtin(position) position: vec4<f32>,
	@location(0) uv: vec2<f32>,
}

@group(0) @binding(0) var sceneTexture: texture_2d<f32>;
@group(0) @binding(1) var sceneSampler: sampler;

fn brightColor(uv: vec2<f32>) -> vec3<f32> {
	let sample = textureSample(sceneTexture, sceneSampler, clamp(uv, vec2<f32>(0.0), vec2<f32>(1.0)));
	if (sample.a < 0.75) {
		return vec3<f32>(0.0);
	}
	let color = sample.rgb;
	let brightness = dot(color, vec3<f32>(0.2126, 0.7152, 0.0722));
	let glow = clamp((brightness - 0.08) / 0.92, 0.0, 1.0);
	return color * glow;
}

@fragment
fn fragmentMain(input: VertexOutput) -> @location(0) vec4<f32> {
	let base = textureSample(sceneTexture, sceneSampler, input.uv).rgb;
	let texel = 1.0 / vec2<f32>(textureDimensions(sceneTexture));
	let horizontal = vec2<f32>(texel.x * 5.0, 0.0);
	let vertical = vec2<f32>(0.0, texel.y * 5.0);
	let diagonal = vec2<f32>(texel.x * 3.5, texel.y * 3.5);
	let outerHorizontal = vec2<f32>(texel.x * 12.0, 0.0);
	let outerVertical = vec2<f32>(0.0, texel.y * 12.0);
	var glow = brightColor(input.uv) * 0.06;
	glow += brightColor(input.uv + horizontal) * 0.12;
	glow += brightColor(input.uv - horizontal) * 0.12;
	glow += brightColor(input.uv + vertical) * 0.12;
	glow += brightColor(input.uv - vertical) * 0.12;
	glow += brightColor(input.uv + vec2<f32>(diagonal.x, diagonal.y)) * 0.09;
	glow += brightColor(input.uv + vec2<f32>(diagonal.x, -diagonal.y)) * 0.09;
	glow += brightColor(input.uv + vec2<f32>(-diagonal.x, diagonal.y)) * 0.09;
	glow += brightColor(input.uv - diagonal) * 0.09;
	glow += brightColor(input.uv + outerHorizontal) * 0.025;
	glow += brightColor(input.uv - outerHorizontal) * 0.025;
	glow += brightColor(input.uv + outerVertical) * 0.025;
	glow += brightColor(input.uv - outerVertical) * 0.025;
	let petalPink = vec3<f32>(1.0, 0.48, 0.82);
	let bloom = glow * petalPink * 2.2;
	return vec4<f32>(min(base + bloom, vec3<f32>(1.0)), 1.0);
}
