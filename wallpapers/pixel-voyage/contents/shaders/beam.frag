// A beam coming from near the viewer and striking far away.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float nearWidth;
    float farWidth;
    float strength;
    float landed;
};

void main() {
    float along = qt_TexCoord0.x;
    float width = max(mix(nearWidth, farWidth, along), 0.001);
    float across = abs(qt_TexCoord0.y - 0.5) * 2.0 / width;
    vec3 colour = along < 0.5 ? mix(vec3(0.69, 0.82, 1.0), vec3(0.39, 0.71, 1.0), along * 2.0)
                              : mix(vec3(0.39, 0.71, 1.0), vec3(1.0, 0.84, 0.59), along * 2.0 - 1.0);
    float soft = pow(max(0.0, 1.0 - across), 2.2) * 0.85;
    float core = 1.0 - smoothstep(0.07, 0.11, across);
    colour = mix(colour, vec3(0.93, 0.97, 1.0), core);
    float a = max(soft, core * 0.92) * strength * smoothstep(0.0, 0.06, along + (1.0 - landed))
              * (1.0 - smoothstep(0.97, 1.0, along));
    fragColor = vec4(colour * a, a) * qt_Opacity;
}
