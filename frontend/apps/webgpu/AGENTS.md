# WebGPU app

`WebGpuAdapter` owns the shared WebGPU device. Initialize it through `WebGpuAdapter.initialize()` and access the device through `WebGpuAdapter.device`; keep device objects out of helper and renderer arguments.

Each page open creates one `WebGpuWorld`. It owns camera input, resize handling, and the render loop, and must be destroyed when the page closes. Elapsed frame time passes through `WebGpu` into the scene uniform for animated materials. `WebGpuScene` owns scene setup, drawing, and scene-resource cleanup, including the triangulated water surface. Water fragments use alpha 0.5 to skip bloom; keep that marker aligned with the threshold in `bloom-fragment.wgsl`. `WebGpu` manages the render target and command submission; `WebGpuBloom` applies the final camera filter.

Keep the experiment's asset and shader paths in source. The world setup has no runtime options.
