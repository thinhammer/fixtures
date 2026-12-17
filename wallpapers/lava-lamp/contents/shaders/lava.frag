// Lava Lamp: wax rising from a warm pool, stretching as it goes, joining and parting, through
// dark liquid. Each piece of wax is a distance from its own surface, joined with a smooth
// minimum, so only pieces that are close ever run together.
#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float time;
    vec2 area;
};

float hash(float n) {
    return fract(sin(n * 78.233) * 43758.5453);
}

float join(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}

// Distance to the wax at a point, in units of screen height; negative inside.
float wax(vec2 u, float t) {
    float wide = area.x / area.y;
    // The pool along the bottom, and the thinner cap that collects at the top.
    float d = (0.915 + 0.018 * sin(u.x * 5.0 + t * 0.31) + 0.012 * sin(u.x * 11.0 - t * 0.23)) - u.y;
    d = join(d, u.y - (0.035 + 0.016 * sin(u.x * 4.0 - t * 0.21) + 0.010 * sin(u.x * 9.0 + t * 0.17)), 0.02);

    for (int i = 0; i < 10; i++) {
        float n = float(i);
        float period = 26.0 + 30.0 * hash(n + 1.0);
        float turn = t * 6.2831853 / period + 6.2831853 * hash(n + 2.0);
        // From inside the pool to inside the cap, lingering at both ends.
        float y = 0.52 - (0.40 + 0.12 * hash(n + 3.0)) * cos(turn);
        float x = (n + 0.5) / 10.0 * wide + 0.05 * sin(t * 0.11 + n * 2.4) + 0.06 * (hash(n + 4.0) - 0.5);
        float r = 0.048 + 0.062 * hash(n + 5.0);
        // Drawn out along its path while it moves fast.
        float speed = abs(sin(turn));
        vec2 q = vec2((u.x - x) * (1.0 + 0.18 * speed), (u.y - y) * (1.0 - 0.26 * speed));
        // A slow wobble, so no piece is a perfect circle.
        float wobble = 0.07 * sin(3.0 * atan(q.y, q.x + 0.00001) + t * 0.6 + n);
        d = join(d, length(q) - r * (1.0 + wobble), 0.075);
    }
    return d;
}

void main() {
    float wide = area.x / area.y;
    vec2 p = qt_TexCoord0;
    vec2 u = vec2(p.x * wide, p.y);
    float d = wax(u, time);

    // Dark liquid, warmed by the lamp underneath.
    vec3 col = mix(vec3(0.030, 0.008, 0.055), vec3(0.16, 0.030, 0.13), p.y * p.y);
    col *= 1.0 - 0.45 * pow(abs(p.x - 0.5) * 1.9, 2.0);
    vec3 hot = mix(vec3(0.93, 0.14, 0.42), vec3(1.00, 0.46, 0.06), smoothstep(0.15, 1.0, p.y));
    col += hot * 0.16 * exp(-max(d, 0.0) * 34.0);

    // Wax: deeper at its edge, glowing toward the middle, lit from below, glossy above.
    float pixel = 1.5 / area.y;
    float inside = smoothstep(pixel, -pixel, d);
    if (inside > 0.0) {
        float deep = smoothstep(0.0, 0.075, -d);
        vec3 body = mix(hot * 0.62, hot, deep);
        body = mix(body, vec3(1.00, 0.80, 0.34), deep * smoothstep(0.45, 1.02, p.y) * 0.75);
        float rim = 1.0 - smoothstep(0.0, 0.035, -d);
        // Which way the edge faces: compare with a point a little up and to the left.
        float facing = clamp((wax(u + vec2(-0.008, -0.010), time) - d) * 90.0, -1.0, 1.0);
        body += vec3(1.0, 0.72, 0.70) * max(facing, 0.0) * rim * 0.45;
        body += vec3(1.0, 0.55, 0.10) * max(-facing, 0.0) * rim * 0.30;
        col = mix(col, body, inside);
    }
    fragColor = vec4(col, 1.0) * qt_Opacity;
}
