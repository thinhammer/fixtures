// Ray-marched renders of the fleet. Model space: +z is the bow, +y is up.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float ship;
    vec2 origin;     // the part of the picture this draw covers
    vec2 extent;
};

float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float box(vec3 p, vec3 b, float r) {
    vec3 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}
float cyl(vec3 p, float radius, float half_) {          // along z
    vec2 d = vec2(length(p.xy) - radius, abs(p.z) - half_);
    return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}
float cone(vec3 p, float r0, float r1, float half_) {   // along z, r0 aft, r1 fore
    float t = clamp((p.z + half_) / (2.0 * half_), 0.0, 1.0);
    vec2 d = vec2((length(p.xy) - mix(r0, r1, t)) * 0.9, abs(p.z) - half_);
    return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}
// A hull that narrows toward the bow in width and height.
float taper(vec3 p, vec3 aft, vec2 fore, float r) {
    float t = clamp((p.z + aft.z) / (2.0 * aft.z), 0.0, 1.0);
    vec2 size = mix(aft.xy, fore, t);
    return box(p, vec3(size, aft.z), r) * 0.85;
}
float ball(vec3 p, vec3 r) {                           // ellipsoid
    float k0 = length(p / r), k1 = length(p / (r * r));
    return k0 * (k0 - 1.0) / max(k1, 0.0001);
}
float capsule(vec3 p, float radius, float half_) {      // along z
    p.z -= clamp(p.z, -half_, half_);
    return length(p) - radius;
}
float hoop(vec3 p, float radius, float thick) {         // a torus around z
    return length(vec2(length(p.xy) - radius, p.z)) - thick;
}
float melt(float a, float b, float k) {                 // union with a soft join
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}
vec2 nearer(vec2 a, float d, float material) {
    return d < a.x ? vec2(d, material) : a;
}
// A nozzle: a bell with a glowing plate inside. Faces aft.
vec2 nozzle(vec2 m, vec3 p, float radius) {
    float bell = cone(p, radius * 1.12, radius * 0.86, radius * 0.7);
    bell = max(bell, -cyl(p - vec3(0, 0, -radius * 0.6), radius * 0.82, radius * 0.55));
    m = nearer(m, bell, 2.0);
    return nearer(m, cyl(p + vec3(0, 0, radius * 0.1), radius * 0.8, 0.03), 4.0);
}

// A band of exposed machinery cut into a hull: blocks of different depths in a recess.
vec2 trench(vec2 m, float hull, vec3 p, float band, float depth) {
    if (band > 0.06)
        return nearer(m, hull, 1.0);
    vec3 cell = floor(p * vec3(26.0, 34.0, 15.0));
    float inner = max(hull + depth * (0.35 + 0.65 * hash(cell)), band);
    m = nearer(m, max(hull, -band), 1.0);
    return nearer(m, inner * 0.7, 2.0);
}
// Thin mast with a lamp on top.
vec2 mast(vec2 m, vec3 p, float height, float lamp) {
    m = nearer(m, box(p - vec3(0, height * 0.5, 0), vec3(0.008, height * 0.5, 0.008), 0.002), 2.0);
    return nearer(m, length(p - vec3(0, height, 0)) - 0.022, lamp);
}

// Material: 1 hull, 2 dark metal, 3 painted trim, 4 engine, 5 cargo, 6 red lamp, 7 green lamp.
vec2 map(vec3 p) {
    vec2 m = vec2(1e5, 0.0);
    vec3 s = vec3(abs(p.x), p.y, p.z);
    if (ship < 0.5) {                                   // heavy cruiser
        m = nearer(m, taper(p - vec3(0, 0, -0.1), vec3(0.46, 0.27, 1.7), vec2(0.2, 0.13), 0.06), 1.0);
        m = nearer(m, box(p - vec3(0, 0.0, 1.85), vec3(0.62, 0.17, 0.42), 0.09), 1.0);
        m = nearer(m, box(s - vec3(0.64, 0.0, 1.85), vec3(0.06, 0.09, 0.34), 0.02), 3.0);
        m = nearer(m, taper(p - vec3(0, 0.34, -0.55), vec3(0.24, 0.1, 0.8), vec2(0.12, 0.05), 0.03), 1.0);
        m = nearer(m, box(p - vec3(0, 0.55, -0.95), vec3(0.1, 0.15, 0.2), 0.03), 1.0);
        m = nearer(m, box(p - vec3(0, 0.73, -0.93), vec3(0.24, 0.06, 0.15), 0.03), 3.0);
        m = nearer(m, cyl((p - vec3(0, 0.98, -1.0)).xzy, 0.012, 0.22), 2.0);
        m = nearer(m, box(p - vec3(0, -0.34, -0.2), vec3(0.16, 0.1, 0.9), 0.03), 2.0);
        m = nearer(m, box(s - vec3(0.55, -0.04, -1.2), vec3(0.14, 0.2, 0.62), 0.07), 1.0);
        m = nearer(m, box(s - vec3(0.44, -0.04, -1.1), vec3(0.08, 0.05, 0.4), 0.01), 2.0);
        m = nearer(m, box(p - vec3(0, 0, -1.8), vec3(0.45, 0.28, 0.12), 0.04), 2.0);
        m = nozzle(m, s - vec3(0.2, 0.12, -2.0), 0.14);
        m = nozzle(m, s - vec3(0.2, -0.14, -2.0), 0.14);
        m = nozzle(m, s - vec3(0.55, -0.04, -1.9), 0.12);
    } else if (ship < 1.5) {                            // long-range explorer with a habitat ring
        m = nearer(m, cyl(p, 0.14, 1.9), 1.0);
        m = nearer(m, length((p - vec3(0, 0, 2.05)) * vec3(1.0, 1.25, 0.8)) - 0.34, 1.0);
        m = nearer(m, cyl(p - vec3(0, 0, 1.55), 0.22, 0.12), 3.0);
        vec3 q = p - vec3(0, 0, 0.45);
        vec2 ring = vec2(length(q.xy) - 1.05, q.z);
        m = nearer(m, box(vec3(ring, 0.0), vec3(0.1, 0.19, 1.0), 0.05), 1.0);
        m = nearer(m, box(vec3(abs(q.x), q.y, q.z) - vec3(0.55, 0, 0), vec3(0.5, 0.035, 0.05), 0.01), 2.0);
        m = nearer(m, box(vec3(q.x, abs(q.y), q.z) - vec3(0, 0.55, 0), vec3(0.035, 0.5, 0.05), 0.01), 2.0);
        m = nearer(m, cyl(q, 0.27, 0.22), 2.0);
        for (int i = 0; i < 4; i++)
            m = nearer(m, cyl(p - vec3(0, 0, -0.5 - float(i) * 0.22), 0.25, 0.06), 2.0);
        m = nearer(m, length((s - vec3(0.34, 0, -1.3)) * vec3(1.0, 1.0, 0.55)) - 0.2, 3.0);
        m = nearer(m, cyl(p - vec3(0, 0, -1.75), 0.32, 0.22), 1.0);
        m = nozzle(m, p - vec3(0, 0, -2.15), 0.27);
    } else if (ship < 2.5) {                            // freighter
        m = nearer(m, box(p, vec3(0.1, 0.1, 1.8), 0.02), 2.0);
        for (int i = 0; i < 5; i++) {
            vec3 q = vec3(abs(p.x) - 0.33, abs(p.y) - 0.23, p.z - (1.05 - float(i) * 0.52));
            float d = box(q, vec3(0.21, 0.2, 0.23), 0.025);
            d = max(d, -(abs(fract(q.z * 14.0) - 0.5) / 14.0 - 0.008 + max(0.0, 0.19 - abs(q.x)) * 9.0));
            m = nearer(m, d, 5.0);
        }
        m = nearer(m, taper(p - vec3(0, 0.08, 1.88), vec3(0.42, 0.3, 0.38), vec2(0.22, 0.14), 0.07), 1.0);
        m = nearer(m, box(p - vec3(0, 0.45, 1.72), vec3(0.2, 0.09, 0.14), 0.03), 3.0);
        m = nearer(m, box(p - vec3(0, 0, -1.65), vec3(0.62, 0.34, 0.28), 0.09), 1.0);
        m = nozzle(m, s - vec3(0.33, 0.0, -2.1), 0.26);
    } else if (ship < 3.5) {                            // fast escort
        m = nearer(m, cone(p - vec3(0, 0, 0.6), 0.26, 0.015, 1.75), 1.0);
        m = nearer(m, cone(p - vec3(0, 0, -1.35), 0.2, 0.26, 0.22), 2.0);
        float sweep = s.z + s.x * 1.15;
        float wing = max(max(sweep - 0.25, -(s.z + s.x * 0.35) - 1.35), max(s.x - 1.35, abs(p.y + 0.02) - 0.035));
        m = nearer(m, wing * 0.65, 1.0);
        m = nearer(m, cyl(s - vec3(1.32, -0.02, -1.02), 0.09, 0.5), 3.0);
        vec3 f = vec3(s.x - 0.3 - max(p.y, 0.0) * 0.5, p.y - 0.38, p.z + 1.05 + p.y * 0.8);
        m = nearer(m, box(f, vec3(0.022, 0.34, 0.28), 0.008) * 0.8, 3.0);
        m = nearer(m, length((p - vec3(0, 0.19, 0.45)) * vec3(1.6, 1.8, 0.5)) * 0.6 - 0.09, 2.0);
        m = nearer(m, box(s - vec3(0.31, -0.05, -1.1), vec3(0.13, 0.13, 0.5), 0.05), 1.0);
        m = nozzle(m, s - vec3(0.31, -0.05, -1.72), 0.15);
    } else if (ship < 4.5) {                            // twin-hull carrier
        m = nearer(m, taper(s - vec3(0.62, 0, 0), vec3(0.25, 0.22, 1.8), vec2(0.15, 0.1), 0.06), 1.0);
        m = nearer(m, box(p - vec3(0, 0.14, -0.4), vec3(0.62, 0.07, 0.95), 0.02), 1.0);
        m = nearer(m, box(p - vec3(0, 0.215, -0.4), vec3(0.3, 0.012, 0.93), 0.004), 2.0);
        m = nearer(m, box(s - vec3(0.32, 0.23, -0.4), vec3(0.012, 0.012, 0.9), 0.004), 3.0);
        m = nearer(m, box(p - vec3(-0.66, 0.4, -0.75), vec3(0.14, 0.2, 0.27), 0.04), 1.0);
        m = nearer(m, box(p - vec3(-0.66, 0.64, -0.7), vec3(0.2, 0.06, 0.17), 0.02), 3.0);
        m = nearer(m, box(p - vec3(0, 0.1, 0.75), vec3(0.6, 0.05, 0.1), 0.02), 2.0);
        m = nearer(m, box(s - vec3(0.62, 0, -1.82), vec3(0.3, 0.25, 0.14), 0.05), 2.0);
        m = nozzle(m, s - vec3(0.49, 0, -2.04), 0.12);
        m = nozzle(m, s - vec3(0.76, 0, -2.04), 0.12);
    } else if (ship < 5.5) {                            // flagship: armoured spine with side sponsons
        float body = ball(p - vec3(0, 0, 0.25), vec3(0.42, 0.27, 2.1));
        body = melt(body, ball(p - vec3(0, -0.02, -1.15), vec3(0.46, 0.3, 0.95)), 0.18);
        body = max(body, -(p.z + 1.82));                                   // flat stern
        m = trench(m, body, p, abs(p.y + 0.02) - 0.055, 0.075);
        float pod = ball(s - vec3(0.66, -0.07, -0.85), vec3(0.19, 0.17, 1.15));
        pod = max(pod, -(p.z + 1.78));
        m = trench(m, pod, p, abs(p.y + 0.07) - 0.03, 0.05);
        m = nearer(m, box(s - vec3(0.45, -0.06, -0.45), vec3(0.2, 0.035, 0.11), 0.015), 2.0);
        m = nearer(m, box(s - vec3(0.45, -0.06, -1.3), vec3(0.2, 0.035, 0.11), 0.015), 2.0);
        m = nearer(m, box(p - vec3(0, 0.27, -0.45), vec3(0.2, 0.07, 0.75), 0.05), 1.0);
        m = nearer(m, box(p - vec3(0, 0.37, -0.7), vec3(0.13, 0.055, 0.42), 0.035), 1.0);
        m = nearer(m, box(p - vec3(0, 0.49, -0.86), vec3(0.05, 0.1, 0.11), 0.02), 2.0);
        m = nearer(m, box(p - vec3(0, 0.6, -0.84), vec3(0.17, 0.045, 0.13), 0.035), 3.0);
        m = mast(m, p - vec3(0.09, 0.63, -0.9), 0.24, 6.0);
        m = mast(m, p - vec3(-0.07, 0.63, -0.95), 0.15, 2.0);
        m = nearer(m, box(p - vec3(0, -0.31, -0.6), vec3(0.025, 0.13, 0.5), 0.012), 3.0);
        m = nearer(m, box(p - vec3(0, 0.215, 0.95), vec3(0.09, 0.04, 0.3), 0.02), 2.0);
        m = nearer(m, length(s - vec3(0.86, -0.07, -0.7)) - 0.025, p.x > 0.0 ? 7.0 : 6.0);
        m = nozzle(m, p - vec3(0, 0.1, -1.9), 0.14);
        m = nozzle(m, s - vec3(0.21, -0.1, -1.9), 0.13);
        m = nozzle(m, s - vec3(0.66, -0.07, -1.86), 0.12);
    } else if (ship < 6.5) {                            // explorer: habitat wheel and radiators
        m = nearer(m, box(p - vec3(0, 0, 0.1), vec3(0.075, 0.075, 1.65), 0.025), 2.0);
        float head = ball(p - vec3(0, 0, 1.85), vec3(0.33, 0.27, 0.56));
        m = trench(m, head, p, abs(p.y) - 0.028, 0.045);
        for (int i = 0; i < 5; i++)
            m = nearer(m, hoop(p - vec3(0, 0, 1.15 - float(i) * 0.13), 0.14, 0.028), i == 2 ? 3.0 : 1.0);
        vec3 q = p - vec3(0, 0, 0.3);
        float wheel = box(vec3(length(q.xy) - 1.0, q.z, 0.0), vec3(0.085, 0.14, 1.0), 0.045);
        m = trench(m, wheel, p, abs(q.z) - 0.03, 0.04);
        m = nearer(m, box(vec3(abs(q.x) - 0.48, q.y, q.z), vec3(0.45, 0.022, 0.035), 0.008), 2.0);
        m = nearer(m, box(vec3(q.x, abs(q.y) - 0.48, q.z), vec3(0.022, 0.45, 0.035), 0.008), 2.0);
        m = nearer(m, cyl(q, 0.21, 0.24), 1.0);
        m = nearer(m, box(vec3(s.x - 0.46, p.y, p.z + 0.72), vec3(0.36, 0.012, 0.34), 0.004), 2.0);
        for (int i = 0; i < 4; i++)
            m = nearer(m, box(vec3(s.x - 0.46, p.y, p.z + 0.48 + float(i) * 0.16), vec3(0.36, 0.022, 0.012), 0.004), 1.0);
        float aft = box(p - vec3(0, 0, -1.45), vec3(0.27, 0.27, 0.42), 0.11);
        m = trench(m, aft, p, abs(p.y) - 0.05, 0.06);
        m = mast(m, p - vec3(0, 0.25, 1.75), 0.3, 6.0);
        m = nozzle(m, p - vec3(0, 0, -2.05), 0.2);
        m = nozzle(m, s - vec3(0.29, 0.0, -1.95), 0.09);
    } else if (ship < 7.5) {                            // bulk carrier: ribbed holds on a truss
        m = nearer(m, box(p, vec3(0.055, 0.055, 1.75), 0.01), 2.0);
        for (int i = 0; i < 3; i++) {
            float z = 0.9 - float(i) * 0.72;
            vec3 q = vec3(abs(p.x) - 0.34, p.y, p.z - z);
            float tank = capsule(q, 0.26, 0.07);
            m = trench(m, tank, p, abs(abs(q.z) - 0.1) - 0.012, 0.035);
            m = nearer(m, hoop(q, 0.265, 0.016), i == 1 ? 3.0 : 2.0);
            m = nearer(m, box(vec3(p.x, p.y, p.z - z + 0.36), vec3(0.34, 0.03, 0.025), 0.006), 2.0);
        }
        float cab = ball(p - vec3(0, 0.05, 1.9), vec3(0.3, 0.22, 0.45));
        m = trench(m, cab, p, abs(p.y - 0.05) - 0.022, 0.035);
        m = nearer(m, box(p - vec3(0, 0.29, 1.75), vec3(0.13, 0.05, 0.13), 0.03), 3.0);
        float block = box(p - vec3(0, 0, -1.5), vec3(0.5, 0.3, 0.34), 0.14);
        m = trench(m, block, p, abs(p.y) - 0.06, 0.07);
        m = mast(m, p - vec3(0.2, 0.28, -1.6), 0.3, 6.0);
        m = mast(m, p - vec3(-0.2, 0.28, -1.5), 0.2, 7.0);
        m = nozzle(m, s - vec3(0.25, 0.0, -2.0), 0.2);
    } else if (ship < 8.5) {                            // escort: a blade of a ship
        float body = ball(p - vec3(0, 0.02, 0.35), vec3(0.24, 0.17, 1.85));
        float x = min(s.x, 1.25);
        vec3 w = vec3(s.x, p.y + 0.02 - x * x * 0.1, p.z + 0.55 + x * 0.75);
        float wing = ball(w, vec3(1.3, 0.05, 0.62 - x * 0.3));
        body = melt(body, wing, 0.12);
        body = melt(body, capsule(s - vec3(0.26, -0.02, -1.05), 0.125, 0.45), 0.08);
        body = max(body, -(p.z + 1.62));
        m = trench(m, body, p, abs(s.x - 0.55) - 0.018, 0.03);
        m = nearer(m, ball(p - vec3(0, 0.16, 0.7), vec3(0.085, 0.07, 0.34)), 2.0);
        vec3 f = vec3(s.x - 0.26 - max(p.y, 0.0) * 0.45, p.y - 0.24, p.z + 1.25 + p.y * 0.9);
        m = nearer(m, box(f, vec3(0.012, 0.21, 0.17), 0.005) * 0.8, 3.0);
        m = nearer(m, capsule(s - vec3(1.22, 0.11, -1.55), 0.045, 0.34), 2.0);
        m = nearer(m, length(s - vec3(1.22, 0.11, -1.17)) - 0.03, p.x > 0.0 ? 7.0 : 6.0);
        m = nozzle(m, s - vec3(0.26, -0.02, -1.72), 0.115);
    } else {                                            // cruiser: twin hulls and a command deck
        float hulls = ball(s - vec3(0.6, 0, 0.1), vec3(0.22, 0.2, 2.0));
        hulls = max(hulls, -(p.z + 1.6));
        m = trench(m, hulls, p, abs(p.y) - 0.045, 0.06);
        m = nearer(m, box(p - vec3(0, 0.05, -0.35), vec3(0.5, 0.055, 0.62), 0.035), 1.0);
        m = nearer(m, box(p - vec3(0, 0.0, 0.55), vec3(0.45, 0.025, 0.05), 0.012), 2.0);
        m = nearer(m, box(p - vec3(0, 0.0, -1.25), vec3(0.45, 0.025, 0.05), 0.012), 2.0);
        m = nearer(m, box(p - vec3(0, 0.16, -0.5), vec3(0.22, 0.07, 0.36), 0.05), 1.0);
        m = nearer(m, box(p - vec3(0, 0.28, -0.56), vec3(0.1, 0.06, 0.17), 0.035), 3.0);
        m = nearer(m, box(s - vec3(0.6, 0.2, -0.6), vec3(0.07, 0.035, 0.55), 0.02), 3.0);
        m = mast(m, p - vec3(0, 0.33, -0.62), 0.27, 6.0);
        m = nozzle(m, s - vec3(0.6, 0.02, -1.68), 0.14);
    }
    return m;
}

vec3 normalAt(vec3 p) {
    vec2 e = vec2(0.0015, -0.0015);
    return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x +
                     e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}

float shadow(vec3 p, vec3 l) {
    float lit = 1.0, t = 0.03;
    for (int i = 0; i < 48 && t < 4.0; i++) {
        float d = map(p + l * t).x;
        lit = min(lit, 12.0 * d / t);
        t += clamp(d, 0.015, 0.25);
    }
    return clamp(lit, 0.0, 1.0);
}

// Armour plating: two sizes of plate, each its own shade and tilt, with seams between.
// Returns the shade, the seam mask and a tilt for the normal.
vec4 plates(vec3 p, vec3 n) {
    vec3 a = abs(n);
    vec2 uv = a.y > a.x && a.y > a.z ? p.xz : a.x > a.z ? p.zy : p.xy;
    vec2 g = uv * vec2(5.0, 9.0);
    g.x += floor(g.y) * 0.37;
    vec2 cell = floor(g), at = fract(g);
    float seam = smoothstep(0.0, 0.045, min(at.x, 1.0 - at.x)) * smoothstep(0.0, 0.08, min(at.y, 1.0 - at.y));
    vec2 g2 = uv * vec2(17.0, 29.0);
    vec2 cell2 = floor(g2), at2 = fract(g2);
    float fine = smoothstep(0.0, 0.07, min(min(at2.x, 1.0 - at2.x), min(at2.y, 1.0 - at2.y)));
    float tone = hash(vec3(cell, 3.0));
    float shade = (tone < 0.07 ? 0.76 : 0.95 + 0.14 * tone) * (0.96 + 0.08 * hash(vec3(cell2, 9.0)));
    return vec4(shade * (0.6 + 0.4 * seam) * (0.9 + 0.1 * fine), seam,
                (hash(vec3(cell, 11.0)) - 0.5) * 0.09, (hash(vec3(cell, 12.0)) - 0.5) * 0.09);
}

// Rows of lit ports along the sides.
float windows(vec3 p, vec3 n) {
    if (abs(n.y) > 0.62 || abs(n.z) > 0.7)
        return 0.0;
    vec2 g = vec2(p.z * 48.0, p.y * 30.0);
    vec2 cell = floor(g), at = fract(g);
    float row = step(0.62, hash(vec3(cell.y, ship, 1.0)));
    float run = step(0.52, hash(vec3(floor(cell.x / 7.0), cell.y, ship)));   // decks lit in stretches
    return row * run * step(0.3, hash(vec3(cell, ship))) * step(0.22, at.x) * step(at.x, 0.78)
               * step(0.3, at.y) * step(at.y, 0.72);
}

// What polished hull sees: black sky, the sun, a blue world below and a warm nebula.
vec3 sky(vec3 r, vec3 key) {
    vec3 c = vec3(0.012, 0.016, 0.028);
    c += vec3(1.0, 0.92, 0.8) * (pow(max(dot(r, key), 0.0), 60.0) * 2.4 + pow(max(dot(r, key), 0.0), 8.0) * 0.25);
    c += vec3(0.10, 0.24, 0.55) * smoothstep(0.1, -0.7, r.y) * (0.5 + 0.5 * r.x);
    c += vec3(0.35, 0.14, 0.07) * pow(max(dot(r, normalize(vec3(-0.7, 0.3, 0.65))), 0.0), 4.0);
    return c;
}

vec3 engineColour() {
    float role = mod(ship, 5.0);
    return role > 1.5 && role < 2.5 ? vec3(1.0, 0.55, 0.22) : vec3(0.35, 0.65, 1.0);
}

vec3 shade(vec3 p, vec3 rd, float material) {
    vec3 n = normalAt(p);
    if (material > 3.5 && material < 4.5) {
        float face = max(-dot(n, rd), 0.0);
        float rings = 0.8 + 0.2 * sin(length(p.xy) * 190.0);
        return mix(engineColour() * 1.1, vec3(1.25), smoothstep(0.45, 0.95, face)) * rings * 1.25;
    }
    if (material > 5.5)
        return material < 6.5 ? vec3(1.8, 0.12, 0.08) : vec3(0.1, 1.6, 0.45);
    float role = mod(ship, 5.0);
    vec3 base;
    float metal = 0.75, rough = 26.0;
    if (material < 1.5)
        base = vec3(0.21, 0.23, 0.265);
    else if (material < 2.5) {
        base = vec3(0.05, 0.055, 0.065);
        rough = 12.0;
    } else if (material < 3.5)
        base = role < 0.5 ? vec3(0.27, 0.045, 0.035) : role < 1.5 ? vec3(0.42, 0.24, 0.05)
             : role < 2.5 ? vec3(0.36, 0.26, 0.05) : role < 3.5 ? vec3(0.05, 0.14, 0.27) : vec3(0.05, 0.18, 0.15);
    else {
        float pick = hash(vec3(floor(p.z / 0.52 + 0.5), step(0.0, p.x), step(0.0, p.y)));
        base = pick < 0.25 ? vec3(0.26, 0.08, 0.045) : pick < 0.5 ? vec3(0.055, 0.15, 0.18)
             : pick < 0.75 ? vec3(0.27, 0.19, 0.07) : vec3(0.14, 0.15, 0.17);
        metal = 0.35;
    }
    vec4 plate = plates(p, n);
    base *= plate.x;
    vec3 tilt = vec3(plate.z, plate.w, -plate.z);
    vec3 bumped = normalize(n + (tilt - n * dot(tilt, n)));

    vec3 key = normalize(vec3(0.62, 0.66, 0.28));      // the star
    vec3 back = normalize(vec3(-0.75, -0.3, 0.55));    // the world behind
    float ao = 1.0;
    for (int i = 1; i <= 5; i++) {
        float h = 0.035 * float(i);
        ao -= max(h - map(p + n * h).x, 0.0) * (2.0 / float(i));
    }
    ao = clamp(ao, 0.08, 1.0);
    float lit = shadow(p + n * 0.012, key);
    float diffuse = max(dot(bumped, key), 0.0) * lit;
    vec3 r = reflect(rd, bumped);
    float fresnel = pow(1.0 - max(dot(bumped, -rd), 0.0), 4.0);

    vec3 colour = base * (vec3(1.0, 0.9, 0.76) * diffuse * 3.1
                          + vec3(0.12, 0.27, 0.62) * max(dot(bumped, back), 0.0) * 1.5 * ao
                          + vec3(0.085, 0.095, 0.13) * ao);
    colour += sky(r, key) * mix(base * 1.6, vec3(1.0), fresnel) * metal * ao * (dot(r, key) > 0.6 ? 0.25 + 0.75 * lit : 1.0);
    colour += vec3(1.0, 0.93, 0.82) * pow(max(dot(r, key), 0.0), rough) * metal * lit * 0.55 * (0.4 + 0.6 * plate.y);
    colour += vec3(0.3, 0.5, 0.95) * fresnel * max(dot(n, back) + 0.3, 0.0) * 0.55 * ao;       // rim
    // Exhaust light spilling onto the stern.
    colour += engineColour() * smoothstep(-1.2, -2.1, p.z) * max(-n.z, 0.0) * 0.45 * ao;
    if (material < 1.5 || (material > 2.5 && material < 3.5 && role < 2.5))
        colour += mix(vec3(1.0, 0.74, 0.4), vec3(0.75, 0.86, 1.0), step(0.85, hash(floor(p * 9.0)))) * windows(p, n) * 1.5;
    // Filmic roll-off keeps the highlights from clipping flat.
    colour = colour * (2.51 * colour + 0.03) / (colour * (2.43 * colour + 0.59) + 0.14);
    return pow(colour, vec3(0.86));
}

void main() {
    // The same camera for every ship, so the fleet shares one heading.
    vec3 eye = normalize(vec3(0.74, 0.46, -0.62)) * 13.0;
    vec3 forward = normalize(-eye);
    vec3 right = normalize(cross(forward, vec3(0, 1, 0)));
    // cross() above points screen-left in this right-handed model space.
    right = -right;
    vec3 up = normalize(cross(right, forward));
    if (up.y < 0.0)
        up = -up;

    vec4 sum = vec4(0.0);
    for (int i = 0; i < 9; i++) {
        vec2 jitter = (vec2(mod(float(i), 3.0), floor(float(i) / 3.0)) - 1.0) / 3.0;
        vec2 uv = origin + qt_TexCoord0 * extent + jitter / vec2(1024.0, 640.0);
        vec2 q = (uv - 0.5) * vec2(1.6, -1.0);
        vec3 rd = normalize(forward * 3.0 + (right * q.x + up * q.y) * 0.98);
        float t = 9.0;
        for (int k = 0; k < 220 && t < 17.0; k++) {
            vec2 hit = map(eye + rd * t);
            if (hit.x < 0.0012) {
                sum += vec4(shade(eye + rd * t, rd, hit.y), 1.0);
                break;
            }
            t += hit.x * 0.7;
        }
    }
    fragColor = sum / 9.0 * qt_Opacity;
}
