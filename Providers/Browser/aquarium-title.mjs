import * as T from 'three';

// V3 plays once in world space. A matching still survives seeking, XR changes and decoder release.
export function mountAquariumTitle(scene, direct) {
  const poster = new T.TextureLoader().load('./assets/nexus-title.png');
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: T.DoubleSide,
    uniforms: { picture: { value: poster } },
    vertexShader: `
      varying vec2 coords;
      void main() {
        coords=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D picture;
      varying vec2 coords;
      float peak(vec3 c) { return max(c.r,max(c.g,c.b)); }
      void main() {
        vec2 p=gl_FrontFacing?coords:vec2(1.-coords.x,coords.y);
        vec3 color=texture2D(picture,p).rgb;
        // Key the black field, retaining dark edges so the letters read against sunlit clouds.
        vec2 dx=vec2(7./1920.,0.),dy=vec2(0.,7./1080.);
        float edge=max(max(peak(texture2D(picture,p+dx).rgb),peak(texture2D(picture,p-dx).rgb)),
                       max(peak(texture2D(picture,p+dy).rgb),peak(texture2D(picture,p-dy).rgb)));
        float alpha=max(smoothstep(.045,.29,peak(color)),.9*smoothstep(.20,.65,edge));
        if(alpha<.01) discard;
        gl_FragColor=vec4(color,alpha);
      }`,
  });
  material.forceSinglePass = true;
  const title = new T.Mesh(new T.PlaneGeometry(8.2, (8.2 * 9) / 16), material);
  title.name = 'Nexus Arcade • aquarium marquee';
  title.position.set(0, 6.05, 0);
  // A soft, world-space backlight follows the same yaw and visibility as the artwork.
  const glow = new T.Mesh(
    new T.PlaneGeometry(8.5, 3.45),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      vertexShader: material.vertexShader,
      fragmentShader: `
        varying vec2 coords;
        void main() {
          float r = length(2.0 * coords - 1.0);
          if (r >= 1.0) discard;
          vec3 light = mix(vec3(1.0, 1.0, .97), vec3(1.0, .93, .48), smoothstep(.04, .55, r));
          light = mix(light, vec3(1.0, .66, .12), smoothstep(.42, .94, r));
          gl_FragColor = vec4(light, 1.0 - smoothstep(.10, 1.0, r));
        }`,
    }),
  );
  glow.name = 'Aquarium marquee backlight';
  glow.position.z = -0.08;
  glow.raycast = () => {};
  title.renderOrder = 1;
  title.add(glow);
  title.raycast = () => {};
  scene.add(title);
  title.visible = direct;
  // Cylindrical billboard. Use the shared viewer pose for both eyes, never head pitch.
  function faceViewer(eye) {
    title.rotation.y = Math.atan2(eye.x, eye.z);
    return false;
  }
  if (direct) return { update: faceViewer, skip: () => {} };

  const clip = document.createElement('video');
  clip.playsInline = true;
  clip.muted = true;
  clip.preload = 'auto';
  const frames = new T.VideoTexture(clip);
  let lastProgress = 0,
    lastTime = -1,
    started = false,
    finished = false;
  function hold() {
    if (finished) return;
    finished = true;
    title.visible = true;
    material.uniforms.picture.value = poster;
    clip.pause();
    frames.dispose();
    clip.removeAttribute('src');
    clip.load();
  }
  clip.addEventListener('ended', hold, { once: true });
  clip.addEventListener('error', hold, { once: true });
  clip.src = './assets/Nexus-Arcade-Hold.mp4';
  return {
    skip: hold,
    update(eye, elapsed, sound) {
      faceViewer(eye);
      if (finished) return false;
      if (elapsed < 0.35) return false;
      if (!started) {
        started = true;
        title.visible = true;
        material.uniforms.picture.value = frames;
        clip.play().catch(hold);
      }
      if (clip.muted === sound) {
        clip.muted = !sound;
        if (clip.paused && !clip.ended) clip.play().catch(hold);
      }
      if (clip.currentTime !== lastTime) {
        lastTime = clip.currentTime;
        lastProgress = elapsed;
      } else if (elapsed - lastProgress > 12) hold();
      return !finished;
    },
  };
}
