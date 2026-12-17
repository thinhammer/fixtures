// Colours the heat field. Style 0 is after xflame: the face shows only as the
// shape of the flames. Style 1 adds a faint demon behind a warmer fire.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float style;
    float shown;
    vec2 drift;
    vec2 grid;
};
layout(binding = 1) uniform sampler2D fire;
layout(binding = 2) uniform sampler2D glow;

vec3 ember(float v) {
    vec3 c = mix(vec3(4, 1, 1), vec3(40, 4, 2), clamp(v / 0.157, 0.0, 1.0));
    c = mix(c, vec3(120, 14, 2), clamp((v - 0.157) / 0.157, 0.0, 1.0));
    c = mix(c, vec3(205, 45, 0), clamp((v - 0.314) / 0.176, 0.0, 1.0));
    c = mix(c, vec3(255, 112, 0), clamp((v - 0.49) / 0.176, 0.0, 1.0));
    c = mix(c, vec3(255, 196, 40), clamp((v - 0.666) / 0.177, 0.0, 1.0));
    return mix(c, vec3(255, 246, 190), clamp((v - 0.843) / 0.157, 0.0, 1.0)) / 255.0;
}

void main() {
    float v = texture(fire, vec2(qt_TexCoord0.x, qt_TexCoord0.y * shown)).r;
    vec3 colour;
    if (style < 0.5) {
        // xflame's ramp from its default colour: red, then yellow, then white.
        float i = v * 0.36;
        colour = clamp(vec3(i * 3.4, i * 6.0 - 1.1, i * 6.0 - 2.2), 0.0, 1.0);
    } else {
        vec2 at = qt_TexCoord0 - drift / vec2(grid.x, grid.y * shown);
        colour = ember(v) + texture(glow, at).rgb * 0.75 * max(0.0, 1.0 - v * 0.6);
    }
    fragColor = vec4(colour, 1.0) * qt_Opacity;
}
