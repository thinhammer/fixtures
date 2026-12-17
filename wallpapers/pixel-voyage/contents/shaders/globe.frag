// The home world over millions of years: molten rock, seas, a supercontinent that breaks
// apart, then the smoke and the lights of those who live there.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    vec2 area;
    vec2 centre;
    float scale_;
    float earthY;
    float radius;
    float fade;
    float era;        // 0 newborn, 1 green
    float parted;     // 0 one supercontinent, 1 separate continents
    float smoke;      // fires and industry
    float lights;     // cities
    float sun;        // where the sun is, as an angle
    float spin;
    float time;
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

// Where the camera faces half way through the ages; the continents are laid out around it.
const vec3 FRONT = vec3(0.985, 0.0, 0.17);
const vec3 RIGHT = vec3(0.17, 0.0, -0.985);
const vec3 UP = vec3(0.0, 1.0, 0.0);

vec3 place(float x, float y, float z) {
    return normalize(FRONT * z + RIGHT * x + UP * y);
}

// The middle of continent i: huddled together at first, then carried apart.
vec3 continent(int i) {
    vec3 from, to;
    float t = smoothstep(0.0, 1.0, parted);
    if (i == 0) { from = place(-0.22, 0.14, 1.0); to = place(-0.85, 0.42, 0.62); }
    else if (i == 1) { from = place(0.24, 0.2, 1.0); to = place(0.52, 0.66, 0.72); }
    else if (i == 2) { from = place(0.16, -0.24, 1.0); to = place(0.62, -0.42, 0.7); }
    else if (i == 3) { from = place(-0.2, -0.22, 1.0); to = place(-0.38, -0.66, 0.68); }
    else if (i == 4) { from = place(1.0, 0.1, -0.5); to = place(1.0, 0.05, -0.2); }
    else { from = place(-0.6, -0.1, -1.0); to = place(-1.0, -0.1, -0.35); }
    return normalize(mix(from, to, t));
}

float reach(int i) {
    return i == 0 ? 0.43 : i == 1 ? 0.37 : i == 2 ? 0.34 : i == 3 ? 0.29 : i == 4 ? 0.4 : 0.45;
}

// Height of the ground above the finished sea level. Each continent carries its own noise,
// so a coastline keeps its shape as it moves and no seam shows where two ranges meet.
float ground(vec3 s) {
    float h = -0.6;
    for (int i = 0; i < 6; i++) {
        vec3 d = s - continent(i);
        float near_ = reach(i) - length(d);
        if (near_ < -0.45)
            continue;
        vec3 own = d + float(i) * 7.3;
        h = max(h, near_ + (fbm(own * 3.2, 5) - 0.5) * 0.62 + (fbm(own * 11.0, 4) - 0.5) * 0.16);
    }
    return h;
}

// Town k of continent i.
vec3 town(int i, int k) {
    vec3 c = continent(i);
    float a = float(i) * 2.4 + float(k) * 2.2;
    vec3 tx = normalize(cross(vec3(0.0, 1.0, 0.0), c)), ty = cross(c, tx);
    float out_ = k == 0 ? 0.04 : 0.17 + 0.04 * float(k);
    return normalize(c + (tx * cos(a) + ty * sin(a)) * out_);
}

float along(vec3 p, vec3 a, vec3 b) {
    vec3 ab = b - a;
    return length(p - a - ab * clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0));
}

void main() {
    vec2 q = (qt_TexCoord0 * area - centre) / scale_ - vec2(0.0, earthY);
    float r = length(q) / radius;
    float pixel = 1.0 / (scale_ * radius);
    vec3 light = normalize(vec3(sin(sun) * 0.95, -0.3, cos(sun)));
    float green = smoothstep(0.40, 0.72, era), water = smoothstep(0.12, 0.45, era), aired = smoothstep(0.2, 0.5, era);
    vec3 air = mix(vec3(1.0, 0.35, 0.12), vec3(0.28, 0.55, 1.0), aired);

    // A thin shell of air beyond the limb, bright only where the sun reaches it.
    float above = max(r - 1.0, 0.0);
    float sunward = smoothstep(-0.35, 0.7, dot(vec3(q / max(length(q), 0.001), 0.0), light) + light.z * 0.25);
    vec4 colour = vec4(air * (exp(-above * 55.0) * 0.55 + exp(-above * 13.0) * 0.14) * sunward, 0.0);

    if (r < 1.0 + pixel) {
        vec2 f = q / radius;
        float z = sqrt(max(0.0, 1.0 - dot(f, f)));
        vec3 n = vec3(f, z);
        vec3 s = vec3(cos(spin) * n.x + sin(spin) * n.z, n.y, -sin(spin) * n.x + cos(spin) * n.z);

        float h = ground(s);
        float level = mix(-0.22, 0.0, water);
        float land = smoothstep(level - 0.006, level + 0.006, h);

        // Relief: tilt the normal by the slope of the ground.
        vec3 tx = normalize(cross(vec3(0.0, 1.0, 0.0), s) + 0.0001), ty = cross(s, tx);
        float e = 0.012;
        vec2 slope = vec2(ground(normalize(s + tx * e)) - h, ground(normalize(s + ty * e)) - h) / e;
        vec3 sn = normalize(s - (tx * slope.x + ty * slope.y) * 0.07 * land);
        vec3 bumped = vec3(cos(spin) * sn.x - sin(spin) * sn.z, sn.y, sin(spin) * sn.x + cos(spin) * sn.z);

        float detail = fbm(s * 11.0, 5);
        float dry = fbm(s * 3.1 + 7.0, 4);
        vec3 rock = mix(vec3(0.10, 0.075, 0.065), vec3(0.36, 0.25, 0.17), smoothstep(0.3, 0.7, detail));
        vec3 life = mix(vec3(0.045, 0.13, 0.055), vec3(0.16, 0.22, 0.09), smoothstep(0.35, 0.65, detail));
        life = mix(life, vec3(0.46, 0.34, 0.2), smoothstep(0.46, 0.60, dry));              // deserts
        life = mix(life, vec3(0.27, 0.22, 0.19), smoothstep(0.17, 0.3, h + (detail - 0.5) * 0.3)); // mountains
        vec3 soil = mix(rock, life, green);
        vec3 sea = mix(vec3(0.006, 0.035, 0.10), vec3(0.02, 0.17, 0.26), smoothstep(level - 0.2, level, h));
        vec3 surface = mix(mix(rock * 0.5, sea, water), soil, land);
        float ice = aired * smoothstep(0.80, 0.90, abs(s.y) + (detail - 0.5) * 0.35);
        surface = mix(surface, vec3(0.82, 0.86, 0.9), ice);

        // Weather: swirled, so it never lies in stripes.
        vec3 swirl = vec3(fbm(s * 2.6 + time * 0.03, 4), fbm(s * 2.6 + 19.0, 4), fbm(s * 2.6 + 41.0 - time * 0.03, 4));
        float cloud = smoothstep(0.50, 0.78, fbm(s * 3.0 + swirl * 2.6 + vec3(time * 0.05, 0.0, 0.0), 6)) * aired * 0.85;

        float facing = dot(bumped, light);
        float smoothFacing = dot(n, light);
        float day = smoothstep(-0.08, 0.35, smoothFacing);
        vec3 sunlight = mix(vec3(1.0, 0.62, 0.38), vec3(1.0, 0.96, 0.9), smoothstep(0.0, 0.5, smoothFacing));
        vec3 lit = surface * (sunlight * max(facing, 0.0) * day * 1.9 + vec3(0.012, 0.018, 0.035));
        // The sun glints off open water.
        vec3 half_ = normalize(light + vec3(0.0, 0.0, 1.0));
        lit += sunlight * pow(max(dot(n, half_), 0.0), 90.0) * 0.55 * water * (1.0 - land) * (1.0 - cloud) * day;
        lit = mix(lit, sunlight * (max(smoothFacing, 0.0) * 1.05 * day + 0.015), cloud * 0.7);

        // Smoke from their fires, leaning with the wind.
        if (smoke > 0.0) {
            float plume = 0.0, fire = 0.0;
            vec3 wind = normalize(cross(vec3(0.15, 1.0, 0.1), s));
            float churn = fbm(s * 17.0 - wind * time * 0.9, 5);
            vec3 bent = s + (vec3(fbm(s * 13.0, 3), fbm(s * 13.0 + 9.0, 3), fbm(s * 13.0 + 21.0, 3)) - 0.5) * 0.1;
            for (int i = 0; i < 6; i++)
                for (int k = 0; k < 3; k++) {
                    vec3 at_ = town(i, k);
                    fire += exp(-dot(s - at_, s - at_) / 0.00006);
                    vec3 d = bent - at_;
                    float run = dot(d, wind);
                    if (run < -0.03 || run > 0.4 || dot(d, d) > 0.2)
                        continue;
                    float width = 0.024 + max(run, 0.0) * 0.36;
                    float off = length(d - wind * run);
                    plume = max(plume, exp(-off * off / (width * width)) * smoothstep(-0.02, 0.008, run)
                                        * (1.0 - smoothstep(0.03, 0.02 + 0.36 * smoke, run)));
                }
            plume = plume * smoothstep(0.25, 0.75, churn) * smoothstep(0.0, 0.3, smoke);
            vec3 haze = mix(vec3(0.3, 0.27, 0.25), vec3(0.66, 0.65, 0.65), churn) * (sunlight * (0.3 + max(smoothFacing, 0.0)) * day + 0.05);
            lit = mix(lit, haze, min(plume * 1.3, 0.85));
            lit += vec3(1.0, 0.45, 0.1) * fire * land * smoke * (1.0 - lights) * 0.9;
        }

        // Haze thickens toward the limb.
        float limb = pow(1.0 - z, 2.2);
        lit = mix(lit, air * (day * 0.85 + 0.012), limb * 0.8 * aired);

        // Young rock glows through its cracks.
        float molten = 1.0 - smoothstep(0.02, 0.3, era);
        if (molten > 0.0) {
            float crack = pow(1.0 - abs(fbm(s * 4.0 + swirl * 1.5, 5) - 0.5) * 2.0, 11.0);
            lit += (vec3(1.0, 0.33, 0.05) * crack * 1.2 + vec3(0.12, 0.02, 0.0)) * molten * (0.35 + 0.65 * z);
        }

        // Cities: bright hearts, the sprawl around them and the roads between, seen at night.
        float night = 1.0 - smoothstep(-0.12, 0.18, smoothFacing);
        if (lights * night > 0.0) {
            float core = 0.0, sprawl = 0.0, road = 0.0;
            for (int i = 0; i < 6; i++) {
                vec3 c = continent(i);
                if (dot(s - c, s - c) > 0.5)
                    continue;
                for (int k = 0; k < 4; k++) {
                    vec3 a = town(i, k);
                    float d2 = dot(s - a, s - a);
                    float grown = smoothstep(float(k) * 0.18, float(k) * 0.18 + 0.4, lights);
                    core += exp(-d2 / 0.00018) * grown;
                    sprawl += exp(-d2 / 0.006) * grown;
                    float way = along(s + (noise(s * 40.0) - 0.5) * 0.02, a, town(i, k == 3 ? 0 : k + 1));
                    road += exp(-way * way / 0.000012) * grown;
                }
            }
            float grain = smoothstep(0.55, 0.85, noise(s * 150.0)) + 0.7 * smoothstep(0.66, 0.9, noise(s * 70.0));
            float coast = (1.0 - smoothstep(0.0, 0.045, h - level)) * smoothstep(0.5, 0.7, noise(s * 18.0));
            float glow_ = sprawl * (0.14 + grain * 1.5) + road * (0.25 + grain) * 0.7 + coast * grain * lights * 0.9;
            vec3 shine = vec3(1.0, 0.62, 0.24) * glow_ + vec3(1.0, 0.9, 0.68) * core * 1.8;
            lit += shine * land * (1.0 - cloud * 0.6) * night * min(lights * 1.6, 1.0) * (0.35 + 0.65 * z);
        }

        lit = pow(lit, vec3(0.86));
        float cover = clamp((1.0 - r) / pixel + 0.5, 0.0, 1.0);
        colour = vec4(lit * cover, cover) + colour * (1.0 - cover);
    }
    fragColor = colour * fade * qt_Opacity;
}
