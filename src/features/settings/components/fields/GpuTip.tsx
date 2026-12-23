/** Shown only when the engine found no usable GPU (the GPU backend ships with the app). */
export function GpuTip() {
  return (
    <div className="mb-4 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white/60">
      <div className="text-white/80">No compatible graphics card found</div>
      <p className="mt-1">
        The GPU is used automatically when your graphics driver supports Vulkan. Updating
        your AMD, NVIDIA or Intel graphics driver usually fixes this. Then turn dictation
        off and on again here.
      </p>
    </div>
  );
}
