// One generation of Life on a wrapped board. Red holds the cells.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float generation;
    vec2 grid;
};
layout(binding = 1) uniform sampler2D previous;

float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}

void main() {
    vec2 cell = floor(qt_TexCoord0 * grid) + 0.5;
    float alive;
    if (generation < 1.5) {
        alive = step(hash(cell), 0.18);
    } else {
        float n = 0.0;
        for (int y = -1; y <= 1; y++)
            for (int x = -1; x <= 1; x++)
                if (x != 0 || y != 0)
                    n += step(0.5, texture(previous, fract((cell + vec2(x, y)) / grid)).r);
        float was = step(0.5, texture(previous, cell / grid).r);
        alive = was > 0.5 ? step(1.5, n) * step(n, 3.5) : step(2.5, n) * step(n, 3.5);
        // Fresh noise lands in one patch at a time, so the board never settles for good.
        float turn = floor(generation / 40.0);
        vec2 centre = vec2(hash(vec2(turn, 1.0)), hash(vec2(turn, 2.0))) * grid;
        if (mod(generation, 40.0) < 1.0 && distance(cell, centre) < 9.0)
            alive = step(hash(cell + generation), 0.35);
    }
    fragColor = vec4(alive, alive, alive, 1.0) * qt_Opacity;
}
