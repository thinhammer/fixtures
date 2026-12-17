// One step of the fire: each cell takes the heat of the cells under it and cools.
// The previous step is the input texture, so the field lives on the GPU.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float frame;
    float fuel;    // how strongly the face feeds the fire
    float cooling; // less cooling, taller flames
    float shown;   // part of the grid that is on screen; the rest hides the seeds
    vec2 grid;
    vec2 drift;
};
layout(binding = 1) uniform sampler2D previous;
layout(binding = 2) uniform sampler2D face;

float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float heat(vec2 cell) {
    return texture(previous, clamp(cell, vec2(0.5), grid - 0.5) / grid).r;
}

void main() {
    vec2 cell = floor(qt_TexCoord0 * grid) + 0.5;
    float v;
    if (cell.y > grid.y - 3.0) {
        // Hot and cold patches along the floor grow into tongues.
        v = smoothstep(0.25, 0.75, noise(vec2(cell.x * 0.14, frame * 0.09)) * 0.7
                                   + noise(vec2(cell.x * 0.37, frame * 0.23)) * 0.3);
    } else {
        float lean = floor(hash(cell + frame * 1.7) * 3.0) - 1.0;
        vec2 below = cell + vec2(lean * step(0.6, hash(cell.yx + frame)), 1.0);
        v = (heat(below - vec2(1, 0)) + heat(below) * 2.0 + heat(below + vec2(1, 0))
             + heat(below + vec2(0, 1)) * 2.0) / 6.0;
        // Columns cool at different rates.
        float draught = noise(vec2(cell.x * 0.09 + frame * 0.013, frame * 0.02));
        v -= hash(cell * 1.3 + frame) * (0.014 + 0.032 * draught) * cooling;
        vec2 at = (cell - drift) / vec2(grid.x, grid.y * shown);
        if (at.y < 1.0)
            v += texture(face, at).r * fuel * hash(cell + frame * 3.1) * 0.075;
    }
    v = clamp(v, 0.0, 1.0);
    fragColor = vec4(v, v, v, 1.0) * qt_Opacity;
}
