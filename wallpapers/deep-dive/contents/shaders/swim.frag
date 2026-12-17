// Bends a picture so that it swims: a wave running along it, stronger toward one end.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float phase;
    float amount;     // as a share of the picture's width or height
    float waves;
    float upright;    // 1 bends sideways along the height (kelp, tentacles); 0 bends up and down along the width
    float rooted;     // which end holds still: 0 the start, 1 the end
    float tailLength;
    float shorten;
    float roll;
};
layout(binding = 1) uniform sampler2D source;

void main() {
    vec2 uv = qt_TexCoord0;
    float along = upright > 0.5 ? uv.y : uv.x;
    float free_ = rooted > 0.5 ? 1.0 - along : along;
    if (tailLength > 0.0) {
        // Inverse mapping of the continuous tail, with a fixed point at
        // the shoulder. Apply the wave in the uncompressed coordinates.
        float fromTip = 1.0 - free_;
        float inset = max(tailLength - fromTip, 0.0);
        // Ease into the compression to avoid a crease at the shoulder.
        float original = fromTip - inset * smoothstep(0.0, 0.19, inset)
                         * shorten / max(0.05, 1.0 - shorten);
        along = rooted > 0.5 ? original : 1.0 - original;
        if (upright > 0.5)
            uv.y = along;
        else
            uv.x = along;
        free_ = 1.0 - smoothstep(0.0, tailLength, original);
    }
    float shift = sin(along * waves * 6.2831853 - phase) * amount * free_;
    uv += upright > 0.5 ? vec2(shift, 0.0) : vec2(0.0, shift);
    // The dolphin presents the narrow edge of its flukes in profile.
    // The horizontal midline of the extended flukes is at 273 / 500.
    if (roll > 0.0) {
        float edge = roll * (1.0 - smoothstep(0.11, 0.34, uv.x));
        uv.y = 0.546 + (uv.y - 0.546) / (1.0 - 0.56 * edge);
    }
    vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
    fragColor = texture(source, uv) * inside.x * inside.y * qt_Opacity;
}
