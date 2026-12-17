// Adds a picture's light to what is behind it.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float strength;
};
layout(binding = 1) uniform sampler2D source;

void main() {
    fragColor = vec4(texture(source, qt_TexCoord0).rgb * strength * qt_Opacity, 0.0);
}
