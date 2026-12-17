// Plasma: the sum of moving sine fields, mapped onto a colour ramp.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float time;
    vec2 area;
};

vec3 ramp(float v) {
    vec3 c = mix(vec3(13, 14, 34), vec3(32, 72, 130), clamp(v / 0.2, 0.0, 1.0));
    c = mix(c, vec3(55, 175, 205), clamp((v - 0.2) / 0.2, 0.0, 1.0));
    c = mix(c, vec3(200, 225, 235), clamp((v - 0.4) / 0.15, 0.0, 1.0));
    c = mix(c, vec3(230, 160, 100), clamp((v - 0.55) / 0.15, 0.0, 1.0));
    c = mix(c, vec3(205, 62, 72), clamp((v - 0.7) / 0.15, 0.0, 1.0));
    return mix(c, vec3(45, 14, 45), clamp((v - 0.85) / 0.15, 0.0, 1.0)) / 255.0;
}

void main() {
    vec2 p = qt_TexCoord0 * area / area.y * 6.0;
    float t = time * 0.5;
    float v = sin(p.x * 1.1 + t) + sin(p.y * 1.4 - t * 0.8) + sin((p.x + p.y) * 0.7 + t * 0.6)
              + sin(length(p - vec2(4.0 + 2.0 * sin(t * 0.3), 3.0 + 2.0 * cos(t * 0.4))) * 1.6 - t);
    vec2 d = qt_TexCoord0 - 0.5;
    fragColor = vec4(ramp(0.5 + v * 0.125) * (1.0 - dot(d, d) * 0.6), 1.0) * qt_Opacity;
}
