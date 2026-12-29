(() => {
  "use strict";

  const canvas = document.querySelector(".hero-animation");
  const still = document.querySelector(".hero-still");
  const context = canvas?.getContext("2d");
  if (!canvas || !still || !context) return;

  const width = canvas.width;
  const height = canvas.height;
  const center = { x: 937, y: 550 };
  const emblemOrigin = { x: 140, y: 148 };
  const emblemScale = 1.64;
  const lightsDuration = 5000;
  const transformDuration = 1650;
  const beamDuration = 1650;
  const totalDuration = lightsDuration + transformDuration + beamDuration;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const ease = value => value * value * (3 - 2 * value);
  const mix = (start, finish, amount) => start + (finish - start) * amount;

  // Coordinates in the supplied 1448 × 1086 artwork.
  const cubeOutline = new Path2D(
    "M 710 447 Q 710 433 725 416 L 751 397 L 911 336 Q 929 330 948 333 " +
    "L 1128 371 Q 1136 372 1142 383 L 1159 396 Q 1166 400 1166 421 " +
    "L 1165 648 Q 1165 670 1150 681 L 997 758 Q 976 775 952 773 " +
    "L 735 714 Q 713 706 710 679 Z"
  );

  const orbitDefinitions = [
    {
      start: [505, 414], phase: .104, turns: 1.18, behind: true, intensity: .96,
      curves: [
        [725, 190, 1036, 48, 1251, 117], [1413, 155, 1475, 320, 1355, 472],
        [1210, 659, 973, 793, 738, 820], [543, 839, 408, 738, 418, 590], [420, 534, 443, 481, 505, 414]
      ]
    },
    {
      start: [505, 414], phase: .992, turns: 1.29, behind: false, intensity: .83,
      curves: [
        [682, 307, 858, 228, 1046, 243], [1240, 252, 1380, 385, 1312, 526],
        [1252, 703, 937, 880, 661, 864], [488, 859, 337, 795, 310, 700],
        [280, 596, 373, 497, 505, 414]
      ]
    },
    {
      start: [1309, 526], phase: .017, turns: 1.47, behind: true, intensity: .94,
      curves: [
        [1342, 444, 1257, 417, 1166, 410], [962, 388, 674, 480, 570, 609],
        [506, 685, 560, 754, 657, 779], [827, 833, 1062, 736, 1209, 652], [1256, 625, 1296, 562, 1309, 526]
      ]
    }
  ];

  // Follow the outside bevel in the original emblem's pixels, from the lower break
  // around the top to the pointed end on the right.
  const rim = samplePath({
    start: [119, 260],
    curves: [
      [63, 250, 24, 204, 24, 152],
      [24, 86, 76, 33, 140, 33],
      [205, 33, 256, 85, 257, 147],
      [257.3, 153, 257.3, 159, 257, 164]
    ]
  });

  function samplePath(definition) {
    let [x0, y0] = definition.start;
    let distance = 0;
    const points = [{ x: x0, y: y0, distance }];
    for (const [x1, y1, x2, y2, x3, y3] of definition.curves) {
      for (let step = 1; step <= 32; step++) {
        const t = step / 32;
        const n = 1 - t;
        const x = n ** 3 * x0 + 3 * n ** 2 * t * x1 + 3 * n * t ** 2 * x2 + t ** 3 * x3;
        const y = n ** 3 * y0 + 3 * n ** 2 * t * y1 + 3 * n * t ** 2 * y2 + t ** 3 * y3;
        const last = points.at(-1);
        distance += Math.hypot(x - last.x, y - last.y);
        points.push({ x, y, distance });
      }
      x0 = x3;
      y0 = y3;
    }
    return { ...definition, points, length: distance };
  }

  function position(path, progress) {
    const target = clamp(progress) * path.length;
    let low = 0;
    let high = path.points.length - 1;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (path.points[middle].distance < target) low = middle;
      else high = middle;
    }
    const from = path.points[low];
    const to = path.points[high];
    const weight = (target - from.distance) / (to.distance - from.distance);
    return { x: mix(from.x, to.x, weight), y: mix(from.y, to.y, weight) };
  }

  function orbitPosition(orbit, progress) {
    return position(orbit, ((progress % 1 + 1) % 1));
  }

  function imageAt(source) {
    const image = new Image();
    image.src = source;
    return image.decode().then(() => image);
  }

  function makeLayer(w = width, h = height) {
    const surface = document.createElement("canvas");
    surface.width = w;
    surface.height = h;
    return surface;
  }

  function prepareLayers(orbitImage, plateImage, logo) {
    const cube = makeLayer();
    const cubeContext = cube.getContext("2d");
    cubeContext.clip(cubeOutline);
    cubeContext.drawImage(orbitImage, 0, 0, width, height);

    // Keep the supplied artwork around the pedestal and blend the clean plate only around the cube.
    const patch = makeLayer();
    const patchContext = patch.getContext("2d");
    patchContext.drawImage(plateImage, 0, 0, width, height);
    patchContext.globalCompositeOperation = "destination-in";
    patchContext.filter = "blur(24px)";
    patchContext.beginPath();
    patchContext.roundRect(670, 290, 541, 525, 69);
    patchContext.fill();

    const scene = makeLayer();
    const sceneContext = scene.getContext("2d");
    sceneContext.drawImage(orbitImage, 0, 0, width, height);
    sceneContext.drawImage(patch, 0, 0);

    // Use the original JPEG's pixels and soften only the perimeter in the composed scene.
    const emblem = makeLayer(283, 287);
    const emblemContext = emblem.getContext("2d");
    emblemContext.drawImage(logo, 0, 0, 283, 287);
    emblemContext.globalCompositeOperation = "destination-in";
    const { x, y } = emblemOrigin;
    const mask = emblemContext.createRadialGradient(x, y, 119, x, y, 139);
    mask.addColorStop(0, "#000");
    mask.addColorStop(.39, "#000");
    mask.addColorStop(1, "transparent");
    emblemContext.fillStyle = mask;
    emblemContext.fillRect(0, 0, 283, 287);
    return { cube, scene, emblem };
  }

  function glow(x, y, radius, strength) {
    if (strength <= 0) return;
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, "rgba(255,249,255," + strength + ")");
    gradient.addColorStop(.14, "rgba(240,209,255," + (strength * .93) + ")");
    gradient.addColorStop(.4, "rgba(170,58,255," + (strength * .53) + ")");
    gradient.addColorStop(1, "rgba(100,29,255,0)");
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function drawLights(orbits, elapsed, transformation = 0) {
    const progress = elapsed / lightsDuration;
    const pull = ease(clamp(transformation / .76));
    const fade = 1 - ease(clamp((transformation - .14) / .62));
    const emerge = ease(clamp(elapsed / 270)) * fade;
    context.save();
    context.globalCompositeOperation = "lighter";
    for (const orbit of orbits) {
      const current = orbit.phase + progress * orbit.turns;
      for (let index = 4; index >= 0; index--) {
        const point = orbitPosition(orbit, current - index * .00265);
        const behindCube = orbit.behind && context.isPointInPath(cubeOutline, point.x, point.y);
        const visibility = behindCube ? pull : 1;
        const weight = emerge * visibility * orbit.intensity * (1 - index * .17);
        glow(
          mix(point.x, center.x, pull),
          mix(point.y, center.y, pull),
          mix(index === 0 ? 23 : 12, 8, pull),
          weight * (index === 0 ? .92 : .42)
        );
      }
    }
    const pulse = Math.sin(Math.PI * clamp((transformation - .23) / .61));
    glow(center.x, center.y, 92 + pulse * 46, pulse * .24);
    context.restore();
  }

  function useEmblemCoordinates(scale = 1) {
    const size = emblemScale * scale;
    context.translate(center.x, center.y);
    context.scale(size, size);
    context.translate(-emblemOrigin.x, -emblemOrigin.y);
  }

  function drawLogo(emblem, scale, opacity) {
    context.save();
    useEmblemCoordinates(scale);
    context.globalAlpha = opacity;
    context.drawImage(emblem, 0, 0);
    context.restore();
  }

  function drawBeam(progress) {
    const rise = ease(clamp(progress / .13));
    const fade = ease(clamp((1 - progress) / .09));
    const brightness = rise * fade;
    const tailProgress = Math.max(0, progress - .083 * brightness);
    if (tailProgress === progress) return;

    const tail = position(rim, tailProgress);
    const tip = position(rim, progress);
    context.save();
    useEmblemCoordinates();
    context.globalCompositeOperation = "lighter";
    const trail = context.createLinearGradient(tail.x, tail.y, tip.x, tip.y);
    trail.addColorStop(0, "transparent");
    trail.addColorStop(.48, "rgba(158,56,255," + (brightness * .44) + ")");
    trail.addColorStop(1, "rgba(239,205,255," + (brightness * .92) + ")");
    context.strokeStyle = trail;
    context.lineCap = "round";
    context.lineWidth = .7 + brightness * 1.5;
    context.beginPath();
    context.moveTo(tail.x, tail.y);
    for (let step = 1; step <= 12; step++) {
      const point = position(rim, mix(tailProgress, progress, step / 12));
      context.lineTo(point.x, point.y);
    }
    context.stroke();
    glow(tip.x, tip.y, 3 + 8 * brightness, brightness * .91);
    context.restore();
  }

  function play(orbitImage, layers) {
    const orbits = orbitDefinitions.map(samplePath);
    let clock = 0;
    let previousFrame = null;
    let frame = 0;
    let finished = false;

    function draw(time) {
      if (time < lightsDuration) {
        canvas.dataset.phase = "orbits";
        context.drawImage(orbitImage, 0, 0, width, height);
        drawLights(orbits, time);
        return;
      }

      const transformation = clamp((time - lightsDuration) / transformDuration);
      const reveal = ease(clamp((transformation - .23) / .70));
      const logoScale = mix(.74, 1, ease(transformation));
      context.drawImage(layers.scene, 0, 0);
      if (transformation < 1) {
        canvas.dataset.phase = "transform";
        const contraction = ease(clamp((transformation - .14) / .69));
        const cubeScale = mix(1, .64, contraction);
        context.save();
        context.translate(center.x, center.y);
        context.scale(cubeScale, cubeScale);
        context.globalAlpha = 1 - reveal;
        context.drawImage(layers.cube, -center.x, -center.y);
        context.restore();

        // Match the orbit scene exactly at the handoff, then ease into the clean plate.
        if (transformation < .14) {
          context.save();
          context.globalAlpha = 1 - ease(transformation / .14);
          context.drawImage(orbitImage, 0, 0, width, height);
          context.restore();
        }
        drawLogo(layers.emblem, logoScale, reveal);
        drawLights(orbits, time, transformation);
      } else {
        drawLogo(layers.emblem, 1, 1);
      }

      const beam = (time - lightsDuration - transformDuration) / beamDuration;
      if (beam >= 0 && beam < 1) {
        canvas.dataset.phase = "beam";
        drawBeam(beam);
      }
      if (time >= totalDuration) canvas.dataset.phase = "complete";
    }

    function stop() {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(frame);
      draw(totalDuration);
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onMotionPreference);
    }

    function animate(timestamp) {
      if (previousFrame !== null) clock += timestamp - previousFrame;
      previousFrame = timestamp;
      if (clock >= totalDuration) {
        stop();
        return;
      }
      draw(clock);
      frame = requestAnimationFrame(animate);
    }

    function onVisibility() {
      cancelAnimationFrame(frame);
      previousFrame = null;
      if (!document.hidden) frame = requestAnimationFrame(animate);
    }

    function onMotionPreference(event) {
      if (event.matches) stop();
    }

    canvas.hidden = false;
    still.hidden = true;
    if (reducedMotion.matches) {
      stop();
    } else {
      draw(0);
      document.addEventListener("visibilitychange", onVisibility);
      reducedMotion.addEventListener("change", onMotionPreference);
      onVisibility();
    }
  }

  Promise.all([imageAt(canvas.dataset.orbit), imageAt(canvas.dataset.plate), imageAt(canvas.dataset.emblem)])
    .then(([orbitImage, plateImage, logo]) => play(orbitImage, prepareLayers(orbitImage, plateImage, logo)))
    .catch(() => {
      canvas.hidden = true;
      still.hidden = false;
    });
})();
