precision mediump float;

/** @resolution */
uniform vec2 u_resolution;

/** @time */
uniform float u_time;

/** @label Anel @color @default #6F7873 */
uniform vec3 u_ring;

/** @label Ponteiro @color @default #D8A44E */
uniform vec3 u_needle;

/** @label Cauda @color @default #9AA29E */
uniform vec3 u_tail;

void main() {
  vec2 p = (gl_FragCoord.xy - u_resolution * 0.5) / (min(u_resolution.x, u_resolution.y) * 0.5);
  float r = length(p);
  float outer = 1.0 - smoothstep(0.97, 1.0, r);
  float ring = outer * smoothstep(0.86, 0.90, r);

  float ang = u_time * 0.55;
  vec2 d = vec2(cos(ang), sin(ang));
  float along = dot(p, d);
  float perp = abs(dot(p, vec2(-d.y, d.x)));

  float len = 0.68;
  float wn = 0.11 * (1.0 - clamp(along / len, 0.0, 1.0));
  float needle = step(0.0, along) * (1.0 - step(len, along)) * (1.0 - smoothstep(wn, wn + 0.04, perp));

  float lenb = 0.5;
  float wb = 0.09 * (1.0 - clamp(-along / lenb, 0.0, 1.0));
  float tail = step(0.0, -along) * (1.0 - step(lenb, -along)) * (1.0 - smoothstep(wb, wb + 0.04, perp));

  float hub = 1.0 - smoothstep(0.09, 0.12, r);

  vec3 col = u_ring;
  float a = ring;
  col = mix(col, u_tail, tail); a = max(a, tail);
  col = mix(col, u_needle, needle); a = max(a, needle);
  col = mix(col, u_needle, hub); a = max(a, hub);

  gl_FragColor = vec4(col, a);
}
