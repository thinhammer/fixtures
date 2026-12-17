// Deep Dive: everything that is water, sky, rock and light. The creatures are artwork laid on
// top by DeepDiveView.qml. One story of 90 seconds that ends where it began.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float time;
    float waterline;
    vec2 area;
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
    for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = p * 2.03 + vec2(11.7, 5.3);
        a *= 0.5;
    }
    return v;
}

float wide() { return area.x / area.y; }

// Sunset sky and a sea running to the horizon.
vec3 above(vec2 p, float t) {
    float horizon = 0.56;
    float x = p.x, sunX = wide() * 0.74;
    float up = clamp((horizon - p.y) / horizon, 0.0, 1.0);
    vec3 sky = mix(vec3(1.0, 0.62, 0.32), vec3(0.80, 0.34, 0.38), smoothstep(0.0, 0.35, up));
    sky = mix(sky, vec3(0.16, 0.13, 0.33), smoothstep(0.25, 1.0, up));
    // The sun sinks a little while we watch.
    float ss = t < 45.0 ? smoothstep(0.0, 14.0, t) : 0.0;
    vec2 sun = vec2(sunX, horizon - 0.11 + 0.04 * ss);
    float d = length(vec2(x, p.y) - sun);
    sky += vec3(1.0, 0.55, 0.2) * exp(-d * 5.0) * 0.55;
    sky = mix(sky, vec3(1.0, 0.92, 0.68), smoothstep(0.066, 0.062, d));
    // Long thin clouds, lit from below.
    float cloud = smoothstep(0.52, 0.8, fbm(vec2(x * 1.6 + t * 0.012, p.y * 11.0)));
    sky = mix(sky, mix(vec3(0.34, 0.17, 0.30), vec3(1.0, 0.58, 0.36), smoothstep(0.35, 0.0, up)), cloud * 0.6 * smoothstep(0.02, 0.2, up));
    if (p.y < horizon)
        return sky;

    float depth = p.y - horizon;
    float far = 0.12 / (depth + 0.018);                 // distance along the sea
    vec2 sea = vec2((x - wide() * 0.5) * far, far);
    float h1 = fbm(sea * vec2(1.3, 2.6) + vec2(t * 0.25, t * 0.7));
    float h2 = fbm(sea * vec2(3.1, 5.5) - vec2(t * 0.35, -t * 0.9));
    float slope = (h1 - 0.5) * 1.4 + (h2 - 0.5) * 0.9;
    float calm = smoothstep(0.0, 0.09, depth);          // the far sea blurs to a mirror
    slope *= calm;
    vec3 deep = vec3(0.03, 0.09, 0.17);
    vec3 mirror = mix(vec3(0.95, 0.55, 0.34), vec3(0.30, 0.22, 0.40), smoothstep(0.0, 0.3, depth + slope * 0.18));
    vec3 col = mix(deep, mirror, clamp(0.55 + slope * 1.5 - depth * 0.9, 0.0, 1.0));
    // The sun's broken road across the water.
    float road = exp(-pow(abs(x - sunX + slope * 0.08) / (0.03 + depth * 0.32), 2.0));
    float spark = smoothstep(0.50, 0.72, h2) * calm + (1.0 - calm) * 0.6;
    col += vec3(1.0, 0.72, 0.36) * road * spark * 1.1;
    // Haze melts the horizon.
    return mix(vec3(0.93, 0.55, 0.38), col, smoothstep(0.0, 0.028, depth));
}

// The water's own colour at each moment of the descent: top and bottom of the screen.
vec3 water(vec2 p, float t) {
    vec3 top = vec3(0.22, 0.66, 0.70), low = vec3(0.02, 0.20, 0.33);
    float k = smoothstep(36.0, 40.0, t);                                 // twilight
    top = mix(top, vec3(0.05, 0.19, 0.44), k);
    low = mix(low, vec3(0.01, 0.04, 0.15), k);
    k = smoothstep(53.5, 58.0, t);                                       // abyss
    top = mix(top, vec3(0.004, 0.016, 0.040), k);
    low = mix(low, vec3(0.000, 0.004, 0.012), k);
    k = smoothstep(72.0, 76.0, t);                                       // vents
    low = mix(low, vec3(0.035, 0.014, 0.016), k);
    k = smoothstep(79.8, 83.4, t);                                       // the way up
    top = mix(top, vec3(0.34, 0.72, 0.72), k);
    low = mix(low, vec3(0.03, 0.22, 0.36), k);
    return mix(top, low, smoothstep(0.0, 1.0, p.y));
}

// Drifting motes: a grid of soft dots, each with its own place and size.
float motes(vec2 p, float scale, float fall, float sway, float t, float amount) {
    vec2 q = p * scale + vec2(sin(t * 0.3 + p.y * 4.0) * sway, -t * fall * scale);
    vec2 cell = floor(q);
    float h = hash(cell);
    if (h < 1.0 - amount)
        return 0.0;
    vec2 at = fract(q) - 0.5 - (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.6;
    return smoothstep(0.09 + 0.06 * hash(cell + 1.0), 0.0, length(at)) * (0.4 + 0.6 * hash(cell + 9.0));
}

// One rising bubble field: rings with a highlight.
float bubbles(vec2 p, float scale, float speed, float t, float amount) {
    vec2 q = p * scale + vec2(0.0, t * speed * scale);
    q.x += sin(q.y * 1.7 + t * 3.0) * 0.12;
    vec2 cell = floor(q);
    if (hash(cell) < 1.0 - amount)
        return 0.0;
    vec2 at = fract(q) - 0.5 - (vec2(hash(cell + 2.3), hash(cell + 5.9)) - 0.5) * 0.4;
    float r = 0.08 + 0.2 * hash(cell + 4.0);
    float d = length(at);
    return smoothstep(0.035, 0.0, abs(d - r)) * 0.8 + smoothstep(r, 0.0, d) * 0.12
         + smoothstep(r * 0.3, 0.0, length(at + vec2(r * 0.4))) * 0.9;
}

vec3 below(vec2 p, float t) {
    float W = wide();
    vec3 col = water(p, t);

    // Shafts of light from the surface.
    float light = max(1.0 - smoothstep(36.0, 46.0, t), smoothstep(80.0, 83.8, t));
    if (light > 0.0) {
        float a = (p.x - W * 0.62) / (p.y + 0.55);
        float rays = fbm(vec2(a * 7.0 + t * 0.14, t * 0.08)) * fbm(vec2(a * 17.0 - t * 0.11, 3.0));
        col += vec3(0.55, 0.95, 0.85) * pow(rays, 2.0) * 2.55 * (1.0 - smoothstep(0.0, 0.95, p.y)) * light;
        col += vec3(0.5, 0.9, 0.9) * exp(-p.y * 9.0) * (0.25 + 0.35 * fbm(vec2(p.x * 9.0 + t * 0.6, p.y * 22.0 - t))) * light;
    }

    // The reef: a far ridge, then sand with light dancing on it. It sinks past as we leave.
    float reef = smoothstep(15.0, 19.0, t) * (1.0 - smoothstep(36.0, 39.5, t));
    float reefOffset = 0.45 * (1.0 - reef) * (t < 30.0 ? 1.0 : -1.0);
    if (reef > 0.0 && p.y > 0.57 + reefOffset) {
        vec3 openSea = col;
        float drop = reefOffset;
        float ridge = 0.70 + drop + 0.12 * (fbm(vec2(p.x * 2.3, 1.0)) - 0.5) * 2.0;
        col = mix(col, mix(col, vec3(0.01, 0.10, 0.17), 0.65), smoothstep(ridge - 0.004, ridge + 0.004, p.y));
        float sand = 0.875 + drop + 0.035 * sin(p.x * 3.1 + 1.0) + 0.02 * (fbm(vec2(p.x * 6.0, 4.0)) - 0.5);
        if (p.y > sand - 0.004) {
            vec3 ground = mix(vec3(0.46, 0.43, 0.29), vec3(0.14, 0.17, 0.17), smoothstep(sand, sand + 0.18, p.y));
            ground *= 0.85 + 0.3 * fbm(p * vec2(30.0, 80.0));
            vec2 c = vec2(p.x * 9.0, (p.y - sand) * 34.0);
            float net = 1.0 - abs(noise(c + vec2(t * 0.6, t * 0.2)) - noise(c * 1.3 - vec2(t * 0.5, -t * 0.3))) * 2.2;
            ground += vec3(0.45, 0.62, 0.50) * pow(max(net, 0.0), 6.0) * 0.45;
            col = mix(col, ground, smoothstep(sand - 0.004, sand + 0.004, p.y));
        }
        col = mix(openSea, col, reef);
    }

    // Marine snow, thickest in the dark.
    float dark = smoothstep(40.0, 58.0, t) * (1.0 - smoothstep(80.0, 85.0, t));
    float snow = motes(p, 16.0, 0.030, 0.3, t, 0.22) * 0.55 + motes(p + 7.0, 34.0, 0.018, 0.5, t, 0.25) * 0.4;
    col += vec3(0.45, 0.62, 0.72) * snow * (0.18 + 0.55 * dark);
    // Tiny lights of other lives.
    float life = smoothstep(56.0, 60.0, t) * (1.0 - smoothstep(72.0, 76.0, t));
    col += vec3(0.15, 0.85, 0.75) * motes(p + 31.0, 9.0, -0.006, 0.8, t, 0.07) * life * (0.6 + 0.4 * sin(t * 2.0 + p.x * 30.0));

    // Vents: black rock, the glow at each mouth and the smoke pouring up from it.
    float vent = smoothstep(73.0, 76.5, t) * (1.0 - smoothstep(79.6, 82.4, t));
    if (vent > 0.0) {
        float drop = (1.0 - vent) * 0.6;
        for (int i = 0; i < 3; i++) {
            float fi = float(i);
            vec2 mouth = vec2(W * (i == 0 ? 0.20 : i == 1 ? 0.55 : 0.81), (i == 0 ? 0.60 : i == 1 ? 0.71 : 0.54) + drop);
            float up = mouth.y - p.y;
            if (up > 0.0) {
                float bend = (fbm(vec2(up * 4.0 - t * 0.7, fi * 9.0)) - 0.5) * up * 0.55 + up * up * 0.12;
                float width = 0.014 + up * 0.20;
                float body = exp(-pow(abs(p.x - mouth.x - bend) / width, 2.0));
                float curl = fbm(vec2((p.x - mouth.x - bend) * 17.0, p.y * 13.0 + t * 1.6) + fi * 5.0);
                float smoke = clamp(body * (curl * 2.4 - 0.55), 0.0, 1.0) * (1.0 - smoothstep(0.25, 0.7, up));
                vec3 tint = mix(vec3(0.16, 0.13, 0.14), vec3(1.0, 0.45, 0.12), exp(-up * 14.0));
                col = mix(col, tint, smoke * vent);
            }
            col += vec3(1.0, 0.45, 0.12) * exp(-length((p - mouth) * vec2(1.0, 1.6)) * 13.0) * 0.55 * vent
                   * (0.85 + 0.15 * sin(t * 7.0 + fi * 2.0));
        }
        float rock = 0.90 + drop + 0.09 * (fbm(vec2(p.x * 4.0, 8.0)) - 0.5) * 2.0;
        vec3 stone = vec3(0.028, 0.018, 0.017) * (0.5 + 1.2 * fbm(p * 24.0));
        stone += vec3(0.8, 0.25, 0.05) * pow(max(1.0 - abs(noise(p * 14.0) - 0.5) * 9.0, 0.0), 3.0) * 0.35;
        col = mix(col, stone, smoothstep(rock - 0.004, rock + 0.004, p.y) * vent);
    }

    // The rush of bubbles that carries us up.
    float rush = smoothstep(78.8, 81.1, t) * (1.0 - smoothstep(82.8, 85.4, t));
    if (rush > 0.0)
        col += vec3(0.65, 0.92, 1.0) * rush
               * (bubbles(p, 6.0, 0.75, t, 0.30) * 0.75 + bubbles(p + 13.0, 13.0, 0.55, t, 0.34) * 0.5
                  + bubbles(p + 41.0, 27.0, 0.4, t, 0.30) * 0.3);
    // A first flurry as we go under.
    float dip = smoothstep(9.5, 11.2, t) * (1.0 - smoothstep(12.0, 14.8, t));
    if (dip > 0.0)
        col += vec3(0.7, 0.95, 1.0) * dip * (bubbles(p, 9.0, 0.45, t, 0.25) * 0.6 + bubbles(p + 5.0, 22.0, 0.3, t, 0.25) * 0.35);
    return col;
}

void main() {
    float t = mod(time, 90.0);
    vec2 p = qt_TexCoord0 * vec2(wide(), 1.0);
    // Carry the sunset clock through zero so the reflection and clouds loop.
    float skyTime = t > 45.0 ? t - 90.0 : t;
    float line = waterline + 0.012 * sin(p.x * 9.0 + t * 2.1)
                              + 0.006 * sin(p.x * 21.0 - t * 2.7);
    float depth = p.y - line;
    // Only shade both scenes within the thin refractive band at the surface.
    vec3 col;
    if (depth < -0.016)
        col = above(p, skyTime);
    else if (depth > 0.016)
        col = below(p, t);
    else {
        float lens = exp(-abs(depth) * 115.0);
        vec2 uv = p + vec2(0.0, 0.008 * lens);
        col = mix(above(uv, skyTime), below(uv, t), smoothstep(-0.016, 0.016, depth));
        col += vec3(0.68, 0.91, 0.95) * lens * lens * 0.48;
    }
    // Let the dolphin’s illustrated look spread across the sunset before the dip.
    float toon = smoothstep(5.65, 7.1, t) * (1.0 - smoothstep(15.0, 17.0, t));
    if (toon > 0.0 && depth < 0.016) {
        vec3 bands = (floor(col * 8.0) + smoothstep(vec3(0.35), vec3(0.65), fract(col * 8.0))) / 8.0;
        col = mix(col, bands * vec3(1.04, 1.07, 1.18), toon * (1.0 - smoothstep(-0.016, 0.016, depth)));
    }
    vec2 v = qt_TexCoord0 - 0.5;
    col *= 1.0 - dot(v, v) * 0.45;
    fragColor = vec4(col, 1.0) * qt_Opacity;
}
