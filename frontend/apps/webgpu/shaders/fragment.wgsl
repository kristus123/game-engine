struct VertexOutput {
	@builtin(position) position: vec4<f32>,
	@location(0) color: vec4<f32>,
	@location(2) worldPosition: vec3<f32>,
	@location(3) @interpolate(flat) material: f32,
}
struct SceneUniforms {
	viewProjection: mat4x4<f32>,
	time: f32,
}

@group(0) @binding(0) var<uniform> scene: SceneUniforms;
@group(0) @binding(1) var grassAlbedo: texture_2d<f32>;
@group(0) @binding(2) var grassSampler: sampler;

@fragment
fn fragmentMain(input: VertexOutput) -> @location(0) vec4<f32> {
	let groundUv = input.worldPosition.xz / 2.0;
	let groundAlbedo = textureSample(grassAlbedo, grassSampler, groundUv).rgb;
	let x = input.worldPosition.x;
	let z = input.worldPosition.z;
	let phaseA = x * 0.2 + z * 0.11 + scene.time * 1.15;
	let phaseB = x * -0.14 + z * 0.24 - scene.time * 0.9;
	let phaseC = (x + z) * 0.21 + scene.time * 1.35;
	let phaseD = x * 0.07 - z * 0.33 + scene.time * 0.8;
	let waveA = sin(phaseA);
	let waveB = cos(phaseB);
	let waveC = sin(phaseC);
	let waveD = cos(phaseD);
	let linePhase = phaseA + sin(phaseB) * 0.15 + sin(phaseD) * 0.08;
	let lineDistance = abs(cos(linePhase));
	let lineAA = max(fwidth(lineDistance), 0.003);
	var surfaceColor = input.color.rgb;
	if (input.material == 1.0) {
		surfaceColor = groundAlbedo;
	}
	if (input.material == 3.0) {
		let slopeX = 0.124 * cos(phaseA) + 0.056 * sin(phaseB) + 0.0378 * cos(phaseC) - 0.0056 * sin(phaseD);
		let slopeZ = 0.0682 * cos(phaseA) - 0.096 * sin(phaseB) + 0.0378 * cos(phaseC) + 0.0264 * sin(phaseD);
		let waterNormal = normalize(vec3<f32>(-slopeX, 1.0, -slopeZ));
		let lightDirection = normalize(vec3<f32>(-0.45, 0.72, 0.52));
		let halfDirection = normalize(lightDirection + vec3<f32>(0.0, 1.0, 0.0));
		let diffuse = max(dot(waterNormal, lightDirection), 0.0);
		let specular = pow(max(dot(waterNormal, halfDirection), 0.0), 48.0);
		let heightShade = clamp((input.worldPosition.y + 2.63) / 2.56, 0.0, 1.0);
		let deepWater = vec3<f32>(0.004, 0.026, 0.09);
		let oceanBlue = vec3<f32>(0.018, 0.16, 0.32);
		let waterLight = 0.36 + heightShade * 0.18 + diffuse * 0.42;
		surfaceColor = mix(deepWater, oceanBlue, waterLight);
		surfaceColor += vec3<f32>(0.28, 0.68, 0.92) * specular;
		let crestStroke = 1.0 - smoothstep(0.035, 0.035 + lineAA, lineDistance);
		let waveBreakup = smoothstep(-0.2, 0.6, waveB * 0.7 + waveC * 0.3 + waveD * 0.2);
		let foam = crestStroke * smoothstep(0.9, 0.99, waveA) * waveBreakup;
		surfaceColor = mix(surfaceColor, vec3<f32>(0.68, 0.94, 1.0), foam * 0.8);
		return vec4<f32>(surfaceColor, 0.5);
	}
	return vec4<f32>(surfaceColor, input.color.a);
}
