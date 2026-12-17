// Falling glyphs: each column has its own speed, trail and offset.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float time;
    float glyphs;
    vec2 area;
};
layout(binding = 1) uniform sampler2D atlas;

float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}

void main() {
    float size = max(8.0, area.y / 55.0);
    vec2 px = qt_TexCoord0 * area;
    vec2 cell = floor(px / size);
    float rows = ceil(area.y / size);
    float seed = hash(vec2(cell.x, 3.0));
    float length = 8.0 + floor(hash(vec2(cell.x, 5.0)) * 22.0);
    float head = mod(seed * 97.0 + time * (5.0 + hash(vec2(cell.x, 9.0)) * 11.0), rows + length);
    float behind = head - cell.y;
    vec3 colour = vec3(0.008, 0.024, 0.016);
    if (behind >= 0.0 && behind < length) {
        // A glyph changes now and then.
        float pick = floor(hash(cell + floor(time * 0.7 + hash(cell) * 9.0)) * glyphs);
        float ink = texture(atlas, vec2((pick + fract(px.x / size)) / glyphs, fract(px.y / size))).a;
        float fade = 1.0 - behind / length;
        vec3 tint = hash(vec2(cell.x, 6.0)) < 0.04 ? vec3(0.45, 0.75, 0.8) : vec3(0.22, 0.75, 0.42);
        colour += ink * (behind < 1.0 ? vec3(0.9, 1.0, 0.94) : tint * fade * fade * 1.2);
    }
    fragColor = vec4(colour, 1.0) * qt_Opacity;
}
