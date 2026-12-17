// The Big Bang: a flash, then fire, a shock front and debris that leave the screen on every side.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float age;        // seconds since it began
    vec2 area;
    vec2 centre;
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

void main() {
    // In units of the distance to the farthest corner, so 1 is "off the screen".
    float corner = length(max(centre, area - centre));
    vec2 p = (qt_TexCoord0 * area - centre) / corner;
    float r = length(p);
    vec2 dir = p / max(r, 0.0001);
    float a = atan(p.y, p.x) / 6.2831853 + 0.5;

    // Fire rushing outward, its front torn into tongues.
    float front = 1.45 * (1.0 - exp(-age * 2.1)) + age * 0.05;
    float boil = fbm(dir * 3.0 + vec2(r * 2.5 - age * 1.4, 0.0));
    float curls = fbm(p * 7.0 / (0.35 + age * 0.55) + 4.0);
    float body = smoothstep(front * (1.18 + boil * 0.5), front * 0.35, r);
    float heat = body * (0.35 + curls * 1.3) * exp(-age * 0.55) * (1.25 - 0.6 * r / max(front, 0.01));
    vec3 fire = vec3(1.0, 0.38, 0.1) * smoothstep(0.02, 0.45, heat) + vec3(0.5, 0.45, 0.2) * smoothstep(0.3, 0.8, heat)
                + vec3(0.3, 0.45, 0.7) * smoothstep(0.65, 1.2, heat);
    fire *= 1.0 - smoothstep(1.8, 4.2, age);

    // The shock front runs ahead of the fire.
    float ring = 1.9 * (1.0 - exp(-age * 1.7));
    float d = r - ring * (0.96 + 0.08 * boil);
    vec3 shock = vec3(0.65, 0.8, 1.0) * (exp(-d * d * 1500.0) + 0.35 * exp(-d * d * 60.0)) * exp(-age * 1.4) * 1.6;

    // Debris thrown past the edges.
    vec3 sparks = vec3(0.0);
    for (int layer = 0; layer < 3; layer++) {
        float count = 120.0 + float(layer) * 73.0;
        float cell = floor(a * count);
        float seed = hash(vec2(cell, float(layer) + 1.0));
        float head = (0.5 + seed * 1.2) * (1.0 - exp(-age * (0.8 + seed))) + age * 0.08 * seed;
        float tail = head * (0.55 + 0.4 * smoothstep(0.0, 3.0, age));
        float along = smoothstep(tail, head, r) * (1.0 - smoothstep(head, head + 0.012, r));
        float across = abs(fract(a * count) - 0.5) / count * 6.2831853 * r * corner;
        vec3 tint = seed < 0.5 ? vec3(1.0, 0.75, 0.45) : vec3(0.75, 0.85, 1.0);
        sparks += tint * along * (1.0 - smoothstep(0.5, 1.8, across)) * step(0.35, seed);
    }
    sparks *= 1.0 - smoothstep(2.0, 4.5, age);

    // The heart of it, and the flash that whites out everything.
    float core = exp(-r * r / (0.004 + age * 0.02)) * exp(-age * 0.9) * 2.0;
    // At the very centre, one clean circle that shrinks away as the universe cools.
    float size = 0.055 * (1.0 - 0.45 * smoothstep(0.5, 4.5, age));
    float edge = 1.5 / corner;
    float stays = 1.0 - smoothstep(3.4, 4.9, age);
    float disc = (1.0 - smoothstep(size - edge, size + edge, r)) * stays;
    float halo = exp(-max(r - size, 0.0) * 38.0) * stays * 0.55;
    float flash = smoothstep(0.0, 0.07, age) * exp(-max(age - 0.07, 0.0) * 5.0) * 1.3;

    vec3 colour = fire + shock + sparks + vec3(1.0, 0.95, 0.85) * core + vec3(1.0, 0.97, 0.93) * flash;
    float cover = clamp(flash + heat * 0.5 * (1.0 - smoothstep(1.0, 3.0, age)), 0.0, 1.0);
    colour = mix(colour + vec3(1.0, 0.82, 0.6) * halo, vec3(1.0, 0.98, 0.94), disc);
    fragColor = vec4(colour, max(cover, disc)) * qt_Opacity;
}
