struct SkyCamera {
	resolution: vec2<f32>,
	yaw: f32,
	pitch: f32,
}

@group(0) @binding(0) var skyTexture: texture_2d<f32>;
@group(0) @binding(1) var skySampler: sampler;
@group(0) @binding(2) var<uniform> camera: SkyCamera;

@fragment
fn fragmentMain(@builtin(position) pixelPosition: vec4<f32>) -> @location(0) vec4<f32> {
	let screen = vec2<f32>(
		pixelPosition.x / camera.resolution.x * 2.0 - 1.0,
		1.0 - pixelPosition.y / camera.resolution.y * 2.0
	);
	let verticalScale = 0.57735026919;
	let aspect = camera.resolution.x / camera.resolution.y;
	let cosPitch = cos(camera.pitch);
	let sinPitch = sin(camera.pitch);
	let forward = vec3<f32>(sin(camera.yaw) * cosPitch, sinPitch, -cos(camera.yaw) * cosPitch);
	let right = vec3<f32>(cos(camera.yaw), 0.0, sin(camera.yaw));
	let up = vec3<f32>(-sin(camera.yaw) * sinPitch, cosPitch, cos(camera.yaw) * sinPitch);
	let direction = normalize(forward + right * (screen.x * verticalScale * aspect) + up * (screen.y * verticalScale));
	let longitude = atan2(direction.x, -direction.z);
	let latitude = asin(clamp(direction.y, -1.0, 1.0));
	let pi = 3.14159265359;
	let textureCoordinates = vec2<f32>(0.5 + longitude / (2.0 * pi), 0.5 - latitude / pi);
	return textureSample(skyTexture, skySampler, textureCoordinates);
}
