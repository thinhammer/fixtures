// The jump: the ships stretch and vanish into warp one at a time, we follow
// through the light, and they come back out one by one at a planet. `time` is the scene time in seconds.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float time;
    vec2 area;
    vec2 heading;
    vec4 world;       // the home world: centre x, y and radius
    vec4 hole;        // the black hole: centre x, y and horizon radius
    // Per ship, back to front: home x, y, size; engine u, v; atlas cell; jump and arrival times.
    vec4 home0; vec4 home1; vec4 home2; vec4 home3; vec4 home4;
    vec4 goal0; vec4 goal1; vec4 goal2; vec4 goal3; vec4 goal4;
    vec4 engine0; vec4 engine1; vec4 engine2; vec4 engine3; vec4 engine4;
};
layout(binding = 1) uniform sampler2D fleet;

float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}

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

float wide() { return area.x / area.y; }
float fit() { return min(1.0, wide() / 1.6); }

// One ship with its atlas cell centred at `centre`, `size` wide, stretched k times forward of its engines.
vec4 drawShip(vec2 p, vec2 centre, float size, float k, vec4 engine) {
    vec2 box_ = vec2(size, size / 1.6);
    vec2 stern = centre + (engine.xy - 0.5) * box_;
    vec2 n = vec2(-heading.y, heading.x);
    vec2 r = p - stern;
    float along = dot(r, heading), across = dot(r, n);
    vec4 sum = vec4(0.0);
    int samples = k > 1.05 ? 10 : 1;
    for (int i = 0; i < samples; i++) {
        // Spreading the samples over several lengths smears the stretch.
        float ki = mix(k, k * 0.55 + 0.45, float(i) / 10.0);
        float a = along > 0.0 ? along / ki : along;
        float b = across * (1.0 + (ki - 1.0) * 0.1 * clamp(a / (size * 0.6), 0.0, 1.0));
        vec2 uv = (stern + heading * a + n * b - centre) / box_ + 0.5;
        vec2 inside = step(vec2(0.002), uv) * step(uv, vec2(0.998));
        sum += textureGrad(fleet, vec2(uv.x, (engine.z + clamp(uv.y, 0.002, 0.998)) / 5.0),
                           dFdx(p.x) / box_.x * vec2(1.0, 0.0), dFdy(p.y) / box_.y * vec2(0.0, 0.2))
               * inside.x * inside.y;
    }
    return sum / float(samples);
}

vec3 glow(vec2 p, vec2 at, float size, float power, float cell) {
    float r = length(p - at) / size;
    vec3 tint = cell > 1.5 && cell < 2.5 ? vec3(1.0, 0.55, 0.22) : vec3(0.4, 0.65, 1.0);
    return tint * power * (0.55 * exp(-r * 30.0) + 0.22 * exp(-r * 9.0));
}

vec3 stars(vec2 p) {
    vec2 cell = floor(p * 90.0);
    float h = hash(cell);
    vec2 at = fract(p * 90.0) - 0.5 - (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.6;
    return vec3(0.75, 0.82, 1.0) * step(0.93, h) * smoothstep(0.16, 0.0, length(at)) * (h - 0.93) * 14.0;
}

// Light streaking past on the way through.
vec3 tunnel(vec2 p, vec2 vanish) {
    vec2 r = p - vanish;
    float far = length(r), a = atan(r.y, r.x) / 6.2831853 + 0.5;
    vec3 colour = vec3(0.01, 0.02, 0.09) + vec3(0.1, 0.18, 0.55) * exp(-far * 2.2)
                  + vec3(0.05, 0.1, 0.35) * fbm(vec3(a * 40.0, far * 3.0 - time * 5.0, 0.0), 4) * smoothstep(0.0, 0.5, far);
    for (int layer = 0; layer < 3; layer++) {
        float count = 110.0 + float(layer) * 61.0;
        float cell = floor(a * count);
        float seed = hash(vec2(cell, float(layer) + 2.0));
        float phase = fract(seed * 9.7 + time * (0.7 + seed * 0.8));
        float head = 0.04 + phase * phase * phase * 2.4;
        float tail = head - (0.04 + phase * phase * 0.8);
        float along = smoothstep(tail, head, far) * (1.0 - smoothstep(head, head + 0.01, far));
        float across = abs(fract(a * count) - 0.5) / count * 6.2831853 * far * area.y;
        vec3 tint = seed < 0.15 ? vec3(1.0, 0.82, 0.6) : vec3(0.62, 0.77, 1.0);
        colour += tint * along * (1.0 - smoothstep(0.5, 1.6 + phase * 2.0, across)) * (0.4 + phase);
    }
    return colour + vec3(0.8, 0.9, 1.0) * exp(-far * 14.0);
}

// Sky with the planet the ship has come to.
// The new world, `radius` big at `at`, over whatever is behind it.
vec3 destination(vec2 p, vec2 at, float radius, float since, vec3 behind) {
    vec2 q = (p - at) / radius;
    float r = length(q);
    vec3 sun = normalize(vec3(-0.65, -0.45, 0.6));
    vec3 colour = behind;
    colour += vec3(0.12, 0.3, 0.7) * exp(-max(r - 1.0, 0.0) * 14.0) * clamp(0.6 - dot(q, -sun.xy) * -0.7, 0.0, 1.0);
    if (r < 1.0) {
        float z = sqrt(1.0 - r * r);
        vec3 n = vec3(q, z);
        float spin = since * 0.012 + 2.0;
        vec3 s = vec3(cos(spin) * n.x + sin(spin) * n.z, n.y, -sin(spin) * n.x + cos(spin) * n.z);
        vec3 drift = vec3(fbm(s * 1.5 + 71.0, 4), fbm(s * 1.5 + 13.0, 4), fbm(s * 1.5 + 29.0, 4));
        float h = fbm(s * 2.0 + drift * 1.5 + 5.0, 6);
        float land = smoothstep(0.50, 0.512, h);
        float detail = fbm(s * 10.0, 5);
        vec3 soil = mix(vec3(0.10, 0.17, 0.09), vec3(0.45, 0.29, 0.16), smoothstep(0.38, 0.6, detail));
        vec3 sea = mix(vec3(0.005, 0.03, 0.11), vec3(0.02, 0.15, 0.3), smoothstep(0.4, 0.5, h));
        vec3 surface = mix(sea, soil, land);
        surface = mix(surface, vec3(0.82, 0.86, 0.9), smoothstep(0.82, 0.92, abs(s.y) + (detail - 0.5) * 0.3));
        vec3 swirl = vec3(fbm(s * 2.4 + 3.0, 4), fbm(s * 2.4 + 37.0, 4), fbm(s * 2.4 + 61.0, 4));
        float cloud = smoothstep(0.50, 0.78, fbm(s * 2.8 + swirl * 2.6, 6));
        float facing = dot(n, sun);
        float day = smoothstep(-0.08, 0.35, facing);
        vec3 sunlight = mix(vec3(1.0, 0.62, 0.38), vec3(1.0, 0.96, 0.9), smoothstep(0.0, 0.5, facing));
        vec3 lit = surface * (sunlight * max(facing, 0.0) * day * 1.9 + vec3(0.012, 0.018, 0.035));
        lit += sunlight * pow(max(dot(n, normalize(sun + vec3(0, 0, 1))), 0.0), 90.0) * 0.5 * (1.0 - land) * (1.0 - cloud) * day;
        lit = mix(lit, sunlight * (max(facing, 0.0) * 1.05 * day + 0.015), cloud * 0.82);
        lit = mix(lit, vec3(0.28, 0.55, 1.0) * (day * 0.85 + 0.012), pow(1.0 - z, 2.2) * 0.8);
        colour = mix(colour, pow(lit, vec3(0.86)), smoothstep(1.0, 0.995, r));
    }
    return colour;
}

// Falling in: which point of the resting scene shows at p once `q` of the way down. Each
// point is drawn toward the hole, the nearest first and fastest, so things are pulled out
// into thinning streams that run into it.
vec2 fall(vec2 p, float q) {
    if (q <= 0.0)
        return p;
    vec2 r = p - hole.xy;
    float d = length(r);
    float turn = q * q * 0.22 / (d + 0.2);
    vec2 u = vec2(r.x * cos(turn) - r.y * sin(turn), r.x * sin(turn) + r.y * cos(turn)) / max(d, 0.001);
    return hole.xy + u * sqrt(d * d + q * q * q * 1.9);
}

// Nothing shows from inside the horizon.
float outside(vec2 p, float q) {
    return q <= 0.0 ? 1.0 : smoothstep(hole.z * 0.95, hole.z * 1.5, length(p - hole.xy)) * (1.0 - smoothstep(0.9, 1.0, q));
}

float burst(float at, float width) {
    float x = (time - at) / width;
    return exp(-x * x);
}

// Older drivers have no array constructors, so the per-ship values are picked one by one.
vec4 pick(int i, vec4 a, vec4 b, vec4 c, vec4 d, vec4 e) {
    return i == 0 ? a : i == 1 ? b : i == 2 ? c : i == 3 ? d : e;
}

void main() {
    vec2 p = qt_TexCoord0 * vec2(wide(), 1.0);
    vec2 corner = vec2(wide() * 0.5, 0.5) + heading * 0.75;
    vec2 middle = vec2(wide() * 0.5, 0.5);

    // Leaving, then the tunnel, then arrival.
    int stage = time < 71.1 ? 0 : time < 77.5 ? 1 : 2;
    float since = time - 77.5;
    // At first only the ships are drawn, over the home world; then open space closes in.
    // At the end the sky thins away, leaving the black hole behind it to be seen.
    float space = stage == 0 ? smoothstep(63.0, 66.2, time) : 1.0 - smoothstep(84.4, 85.8, time);
    vec3 colour = vec3(0.0);
    float worldCover = 0.0;
    if (stage == 0) {
        colour = (vec3(0.004, 0.006, 0.014) + stars(p)) * space;
    } else if (stage == 1) {
        // The way ahead swings from the corner to the middle, and the world grows there.
        vec2 ahead = mix(corner, middle, smoothstep(71.3, 75.6, time));
        colour = tunnel(p, ahead);
        float near_ = smoothstep(73.8, 77.5, time);
        if (near_ > 0.0)
            colour = destination(p, ahead, 0.004 + 0.13 * near_ * near_, 0.0, colour);
    } else {
        // It pops to full size, overshooting a little.
        float pop = 1.0 - exp(-since * 9.0) * cos(since * 13.0);
        vec3 sky = (vec3(0.004, 0.006, 0.014) + stars(p)) * space;
        float q = smoothstep(85.4, 90.4, time);
        vec2 at = fall(p, q);
        float radius = mix(0.134, 0.27, pop);
        colour = mix(sky, destination(at, middle, radius, since, sky), outside(p, q));
        worldCover = (1.0 - smoothstep(0.99, 1.0, length(at - middle) / radius)) * outside(p, q);
    }
    vec3 flash = vec3(0.0);
    float cover = mix(space, 1.0, worldCover);

    for (int i = 0; i < 5; i++) {
        vec4 home = pick(i, home0, home1, home2, home3, home4);
        vec4 goal = pick(i, goal0, goal1, goal2, goal3, goal4);
        vec4 e = pick(i, engine0, engine1, engine2, engine3, engine4);
        vec2 centre;
        float size, k = 1.0, visible = 1.0, power = 0.55, sinking = 0.0;
        vec2 at_ = p;
        if (stage == 0) {
            float go = home.w;
            float turn = e.w;
            // Lift off the world, small; then we close in and the fleet fills the view.
            float lift = smoothstep(58.4 + turn * 0.45, 62.4 + turn * 0.45, time);
            float zoom = smoothstep(61.0, 65.8, time);
            float stretch = smoothstep(go, go + 0.55, time);
            float leave = smoothstep(go + 0.45, go + 0.75, time);
            vec2 from = world.xy + vec2(cos(turn * 2.3 + 0.7), sin(turn * 2.3 + 0.7)) * world.z * 0.45;
            vec2 out_ = world.xy + (home.xy - middle) * 0.75;
            centre = mix(mix(from, out_, lift), home.xy, zoom) + heading * 0.6 * leave * leave;
            size = home.z * mix(mix(0.02, 0.3, lift), 1.0, zoom) * (1.0 - 0.96 * leave);
            k = 1.0 + stretch * stretch * 5.0;
            visible = smoothstep(58.4 + turn * 0.45, 59.2 + turn * 0.45, time) * (1.0 - smoothstep(0.85, 1.0, leave));
            power = 0.6 + smoothstep(go - 1.0, go, time) * 0.7 + stretch;
            vec2 end = home.xy + heading * 0.6 + (e.xy - 0.5) * vec2(home.z, home.z / 1.6) * 0.04;
            flash += vec3(0.75, 0.86, 1.0) * burst(go + 0.76, 0.09) * exp(-length(p - end) * 14.0) * 1.8;
        } else if (stage == 2) {
            float t = time - goal.w;
            if (t < 0.0)
                continue;
            float settle = 1.0 - pow(1.0 - clamp(t / 1.0, 0.0, 1.0), 3.0);
            centre = goal.xy - heading * 0.4 * (1.0 - settle);
            size = goal.z;
            k = 1.0 + 4.0 * pow(1.0 - clamp(t / 0.55, 0.0, 1.0), 2.0);
            sinking = smoothstep(85.6 + e.w * 0.35, 89.6 + e.w * 0.35, time);
            at_ = fall(p, sinking);
            visible = outside(p, sinking);
            vec2 at = goal.xy + (e.xy - 0.5) * vec2(size, size / 1.6);
            flash += vec3(0.75, 0.86, 1.0) * burst(goal.w + 0.04, 0.09) * exp(-length(p - at) * 12.0) * 1.6;
        } else {
            continue;
        }
        vec2 nozzles = centre + (e.xy - 0.5) * vec2(size, size / 1.6);
        vec4 hull = drawShip(at_, centre, size, k, e) * visible;
        colour = colour * (1.0 - hull.a) + hull.rgb;
        cover = cover * (1.0 - hull.a) + hull.a;
        colour += glow(at_, nozzles, size, power * visible, e.z);
    }

    // The way into the tunnel and out of it.
    colour += flash + vec3(0.75, 0.86, 1.0) * (burst(71.1, 0.14) + burst(77.5, 0.2));
    fragColor = vec4(colour, cover) * qt_Opacity;
}
