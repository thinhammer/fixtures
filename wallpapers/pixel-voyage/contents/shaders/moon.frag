// A cratered moon, lit from the same side as its world.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float sun;
};

float hash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p, int octaves) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < octaves; i++) {
        v += a * noise(p);
        p = p * 2.03 + vec3(11.7, 5.3, 8.1);
        a *= 0.5;
    }
    return v;
}

// Craters of one size: a bowl with a raised rim, scattered through space.
float craters(vec3 p, float size, float chance) {
    vec3 cell = floor(p * size);
    float h = 0.0;
    for (int x = -1; x <= 1; x++)
        for (int y = -1; y <= 1; y++)
            for (int z = -1; z <= 1; z++) {
                vec3 c = cell + vec3(x, y, z);
                if (hash(c + 17.0) > chance)
                    continue;
                vec3 at = c + vec3(hash(c), hash(c + 5.0), hash(c + 9.0));
                float wide = 0.2 + 0.45 * hash(c + 13.0);
                float d = length(p * size - at) / wide;
                if (d < 1.8)
                    h += (min(d * d - 1.0, 0.0) * 0.8 + 0.45 * exp(-(d - 1.0) * (d - 1.0) * 14.0)) * wide;
            }
    return h / size;
}

float relief(vec3 p) {
    return craters(p, 2.0, 0.45) + craters(p, 4.6, 0.4) * 0.6 + craters(p, 11.0, 0.35) * 0.35 + fbm(p * 7.0, 5) * 0.035;
}

void main() {
    vec2 f = (qt_TexCoord0 - 0.5) * 2.0;
    float r = length(f);
    float pixel = fwidth(r);
    if (r > 1.0 + pixel)
        discard;
    float z = sqrt(max(0.0, 1.0 - r * r));
    vec3 n = vec3(f * min(1.0, 1.0 / max(r, 0.001)), z);
    vec3 tx = normalize(cross(vec3(0.0, 1.0, 0.0), n) + 0.0001), ty = cross(n, tx);
    float e = 0.012, h = relief(n);
    vec2 slope = vec2(relief(normalize(n + tx * e)) - h, relief(normalize(n + ty * e)) - h) / e;
    vec3 bumped = normalize(n - (tx * slope.x + ty * slope.y) * 0.5);

    float seas = smoothstep(0.46, 0.58, fbm(n * 1.6 + 4.0, 5));
    vec3 ground = mix(vec3(0.34, 0.33, 0.32), vec3(0.16, 0.16, 0.175), seas) * (0.75 + 0.5 * fbm(n * 6.0, 5));
    ground *= 1.0 + h * 0.9;
    vec3 light = normalize(vec3(sin(sun) * 0.95, -0.3, cos(sun)));
    float day = smoothstep(-0.05, 0.2, dot(n, light));
    vec3 colour = ground * (vec3(1.0, 0.96, 0.9) * max(dot(bumped, light), 0.0) * day * 1.5 * (0.7 + 0.3 * z) + vec3(0.025, 0.035, 0.06));
    float cover = clamp((1.0 - r) / max(pixel, 0.0001) + 0.5, 0.0, 1.0);
    fragColor = vec4(pow(colour, vec3(0.86)), 1.0) * cover * qt_Opacity;
}
