// A spiral galaxy seen at a slant, and the shock of its supernova.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    vec4 tint;
    float spin;
    float visibility;
    float pinch;      // the arms draw inward just before the burst
    float scatter;    // and fly apart after it
    float age;        // seconds since the burst, or zero
    float seed;
};

float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) {
        v += a * noise(p);
        p = p * 2.07 + 9.3;
        a *= 0.5;
    }
    return v;
}
vec2 turn(vec2 p, float a) {
    return vec2(cos(a) * p.x - sin(a) * p.y, sin(a) * p.x + cos(a) * p.y);
}

void main() {
    // In units of the galaxy's radius; the quad reaches 2.9 of them.
    vec2 at = (qt_TexCoord0 - 0.5) * 5.8;
    vec2 disc = vec2(at.x, at.y / 0.52) / ((1.0 + scatter * 1.3) * (1.0 - pinch * 0.3));
    float r = length(disc);
    vec2 q = turn(disc, -spin);
    // Unwind along a logarithmic spiral, so that arms become straight bands.
    vec2 s = turn(q, -3.1 * log(r + 0.12));
    float ragged = fbm(s * 3.2 + seed) - 0.5;
    float arm = 0.5 + 0.5 * cos(2.0 * atan(s.y, s.x) + ragged * 3.6);
    float fade = exp(-r * r * 1.9);
    float gas = pow(arm, 2.2) * fade * (0.55 + 1.3 * fbm(s * 7.0 + seed * 2.0));
    float dust = smoothstep(0.45, 0.8, fbm(s * vec2(5.5, 9.0) + seed * 3.0))
                 * pow(0.5 + 0.5 * cos(2.0 * atan(s.y, s.x) + ragged * 3.6 - 1.1), 3.0)
                 * smoothstep(0.08, 0.3, r) * fade;

    vec3 warm = vec3(1.0, 0.86, 0.66);
    vec3 colour = mix(warm, tint.rgb, smoothstep(0.08, 0.55, r)) * gas * 1.25;
    colour += warm * exp(-r * r * 40.0) * 1.1 + warm * exp(-r * 5.5) * 0.45;
    colour += tint.rgb * exp(-r * r * 1.3) * 0.12;                                   // halo
    colour *= 1.0 - dust * 0.8;
    // Star clouds and young clusters strung along the arms.
    vec2 cell = floor(q * 46.0);
    float h = hash(cell + seed);
    float point = smoothstep(0.42, 0.0, length(fract(q * 46.0) - 0.5));
    colour += mix(vec3(0.75, 0.85, 1.0), warm, hash(cell * 3.0)) * point * step(0.9, h) * (arm * 1.3 + 0.2) * fade;
    colour += vec3(1.0, 0.45, 0.6) * smoothstep(0.72, 0.86, noise(s * 11.0 + seed)) * pow(arm, 4.0) * fade * 0.5;
    colour *= 1.0 - smoothstep(0.25, 1.0, scatter);
    float cover = clamp(dust * 0.6 + gas * 0.35, 0.0, 0.7) * (1.0 - scatter);

    if (age > 0.0) {
        float spread = clamp(age / 4.45, 0.0, 1.0);
        float radius = 0.17 + 2.5 * pow(spread, 0.71);
        vec2 e = vec2(at.x, at.y / 0.76);
        float d = length(e);
        vec2 dir = e / max(d, 0.001);
        float torn = fbm(dir * 3.5 + d / radius * 2.0 + seed);
        float wisps = fbm(dir * 9.0 + d / radius * 6.0 - seed);
        float x = (d / radius - 0.9 - (torn - 0.5) * 0.45);
        float shell = exp(-x * x / 0.006) * smoothstep(0.3, 0.75, wisps) * 1.5 + exp(-x * x / 0.07) * torn * 0.55
                      + smoothstep(1.0, 0.2, d / radius) * wisps * 0.12;
        float strength = smoothstep(0.0, 0.22, age) * (1.0 - smoothstep(1.5, 4.45, age));
        colour += mix(tint.rgb, vec3(1.0, 0.93, 0.85), exp(-age * 2.0) * 0.7) * shell * strength;
    }
    float edge = 1.0 - smoothstep(2.6, 2.9, max(abs(at.x), abs(at.y)));
    fragColor = vec4(colour, cover) * visibility * edge * qt_Opacity;
}
