// An ellipse outline, or one half of it.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    vec4 color;
    vec2 box;
    float thickness;
    float half_;
};

void main() {
    vec2 p = (qt_TexCoord0 - 0.5) * box;
    vec2 r = max((box - thickness) * 0.5, vec2(0.5));
    float k0 = length(p / r), k1 = length(p / (r * r));
    float d = abs(k0 * (k0 - 1.0) / max(k1, 0.0001));
    float a = clamp(max(thickness, 1.0) * 0.5 - d + 0.5, 0.0, 1.0) * min(thickness, 1.0);
    if (half_ != 0.0)
        a *= step(0.0, p.y * half_);
    fragColor = vec4(color.rgb, 1.0) * a * qt_Opacity;
}
