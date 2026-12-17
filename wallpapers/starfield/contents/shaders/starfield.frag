// Stars rushing out from the centre, in three layers.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float time;
    vec2 area;
};

float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}

void main() {
    vec2 p = (qt_TexCoord0 - 0.5) * area / area.y;
    float r = max(length(p), 0.001);
    float a = atan(p.y, p.x) / 6.2831853 + 0.5;
    vec3 colour = mix(vec3(0.02, 0.012, 0.035), vec3(0.008, 0.016, 0.04), qt_TexCoord0.x);
    for (int layer = 0; layer < 3; layer++) {
        float count = 90.0 + float(layer) * 47.0;
        float cell = floor(a * count);
        float seed = hash(vec2(cell, float(layer) + 1.0));
        float depth = fract(seed * 7.31 + time * (0.12 + seed * 0.1));
        float head = 0.03 + depth * depth * depth * 1.3;
        float tail = head - (0.008 + depth * depth * 0.14);
        float along = smoothstep(tail, head, r) * (1.0 - smoothstep(head, head + 0.004, r));
        // Distance from the middle of the slice, in pixels.
        float across = abs(fract(a * count) - 0.5) / count * 6.2831853 * r * area.y;
        float line = 1.0 - smoothstep(0.4, 0.8 + depth * 1.6, across);
        vec3 tint = seed < 0.2 ? vec3(1.0, 0.82, 0.76) : seed < 0.55 ? vec3(0.74, 0.83, 1.0) : vec3(0.95);
        colour += tint * along * line * smoothstep(0.0, 0.25, depth);
    }
    fragColor = vec4(colour, 1.0) * qt_Opacity;
}
