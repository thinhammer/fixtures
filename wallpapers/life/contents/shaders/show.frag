// Draws the board as small squares.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    vec2 grid;
};
layout(binding = 1) uniform sampler2D board;

void main() {
    vec2 at = qt_TexCoord0 * grid;
    vec2 inCell = fract(at);
    float alive = step(0.5, texture(board, (floor(at) + 0.5) / grid).r);
    float square = step(0.09, inCell.x) * step(inCell.x, 0.91) * step(0.09, inCell.y) * step(inCell.y, 0.91);
    vec3 tint = mix(vec3(0.5, 0.9, 1.0), vec3(0.66, 0.94, 0.78), qt_TexCoord0.y);
    vec2 d = qt_TexCoord0 - 0.5;
    vec3 colour = mix(vec3(0.012, 0.027, 0.05), tint * (1.0 - dot(d, d)), alive * square);
    fragColor = vec4(colour, 1.0) * qt_Opacity;
}
