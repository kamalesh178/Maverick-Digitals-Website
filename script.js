const root = document.documentElement;
const revealItems = [...document.querySelectorAll("[data-reveal]")];
const storyTrack = document.querySelector(".story-track");
const storyPanels = [...document.querySelectorAll(".story-panel")];
const storyDots = [...document.querySelectorAll(".story-dot")];
const canvas = document.getElementById("globeCanvas");
const overlay = document.querySelector(".globe-overlay");
const form = document.getElementById("consultationForm");
const formStatus = document.getElementById("formStatus");
const year = document.getElementById("year");

if (year) {
  year.textContent = String(new Date().getFullYear());
}

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.18,
      rootMargin: "0px 0px -8% 0px",
    }
  );

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

if (form && formStatus) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const service = String(data.get("service") || "").trim();
    const company = String(data.get("company") || "").trim();
    const project = String(data.get("project") || "").trim();

    if (!name || !email || !phone || !project) {
      formStatus.textContent = "Please complete the required fields before sending.";
      return;
    }

    const subject = encodeURIComponent(`Strategy Consultation Request - ${name}`);
    const body = encodeURIComponent(
      [
        `Name: ${name}`,
        `Email: ${email}`,
        `Phone: ${phone}`,
        `Company: ${company || "Not provided"}`,
        `Service: ${service || "Not specified"}`,
        "",
        "Project details:",
        project,
      ].join("\n")
    );

    formStatus.textContent = "Opening your email app with the consultation details.";
    window.location.href = `mailto:maverickdigitals18@gmail.com?subject=${subject}&body=${body}`;
  });
}

if (canvas && overlay && storyTrack) {
  const ctx = canvas.getContext("2d");
  const tau = Math.PI * 2;
  const degrees = Math.PI / 180;
  const marketLabels = [
    { name: "Mumbai", lon: 72.8777, lat: 19.076, color: "#ff6f3c" },
    { name: "Dubai", lon: 55.2708, lat: 25.2048, color: "#63d4c4" },
    { name: "London", lon: -0.1276, lat: 51.5072, color: "#e7c79a" },
    { name: "New York", lon: -74.006, lat: 40.7128, color: "#ff6f3c" },
    { name: "Sydney", lon: 151.2093, lat: -33.8688, color: "#63d4c4" },
  ];

  const labelNodes = marketLabels.map((market) => {
    const element = document.createElement("div");
    element.className = "location-badge";
    element.textContent = market.name;
    overlay.appendChild(element);
    return { ...market, element };
  });

  const landClusters = [
    { centerLon: -104, centerLat: 47, spanLon: 62, spanLat: 26, step: 5, hue: 0 },
    { centerLon: -60, centerLat: -16, spanLon: 28, spanLat: 35, step: 5, hue: 1 },
    { centerLon: 18, centerLat: 9, spanLon: 28, spanLat: 36, step: 4, hue: 0 },
    { centerLon: 15, centerLat: 54, spanLon: 18, spanLat: 10, step: 4, hue: 1 },
    { centerLon: 88, centerLat: 37, spanLon: 74, spanLat: 28, step: 5, hue: 0 },
    { centerLon: 79, centerLat: 22, spanLon: 12, spanLat: 9, step: 3, hue: 1 },
    { centerLon: 135, centerLat: -25, spanLon: 18, spanLat: 12, step: 4, hue: 1 },
  ];

  const landDots = buildLandDots(landClusters);

  let width = 0;
  let height = 0;
  let centerX = 0;
  let centerY = 0;
  let radius = 0;
  let scrollProgress = 0;
  let ticking = false;

  function buildLandDots(clusters) {
    const dots = [];

    clusters.forEach((cluster) => {
      for (let latOffset = -cluster.spanLat; latOffset <= cluster.spanLat; latOffset += cluster.step) {
        const rowScale = Math.cos((latOffset / cluster.spanLat) * (Math.PI / 2));
        const dynamicSpan = Math.max(cluster.step, cluster.spanLon * Math.max(rowScale, 0.15));

        for (let lonOffset = -dynamicSpan; lonOffset <= dynamicSpan; lonOffset += cluster.step) {
          const lon = cluster.centerLon + lonOffset + Math.sin((latOffset + cluster.centerLon) * 0.18) * 1.4;
          const lat = cluster.centerLat + latOffset + Math.cos((lonOffset + cluster.centerLat) * 0.22) * 1.2;

          dots.push({
            lon,
            lat,
            hue: cluster.hue,
          });
        }
      }
    });

    return dots;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = rect.width * pixelRatio;
    canvas.height = rect.height * pixelRatio;

    width = rect.width;
    height = rect.height;
    centerX = width / 2;
    centerY = height / 2 - 18;
    radius = Math.min(width, height) * 0.29;

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    renderGlobe(scrollProgress);
  }

  function spherePoint(lon, lat) {
    const lonRad = lon * degrees;
    const latRad = lat * degrees;

    return {
      x: Math.cos(latRad) * Math.cos(lonRad),
      y: Math.sin(latRad),
      z: Math.cos(latRad) * Math.sin(lonRad),
    };
  }

  function rotatePoint(point, rotateY, rotateX) {
    const cosY = Math.cos(rotateY);
    const sinY = Math.sin(rotateY);
    const cosX = Math.cos(rotateX);
    const sinX = Math.sin(rotateX);

    const x1 = point.x * cosY - point.z * sinY;
    const z1 = point.x * sinY + point.z * cosY;
    const y2 = point.y * cosX - z1 * sinX;
    const z2 = point.y * sinX + z1 * cosX;

    return {
      x: x1,
      y: y2,
      z: z2,
    };
  }

  function projectPoint(point) {
    return {
      x: centerX + point.x * radius,
      y: centerY + point.y * radius,
    };
  }

  function drawProjectedLine(points, strokeStyle, lineWidth) {
    ctx.beginPath();
    let active = false;

    points.forEach((point) => {
      if (point.visible) {
        if (!active) {
          ctx.moveTo(point.x, point.y);
          active = true;
        } else {
          ctx.lineTo(point.x, point.y);
        }
      } else {
        active = false;
      }
    });

    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  function renderGrid(rotationY, rotationX) {
    for (let lon = -180; lon < 180; lon += 20) {
      const points = [];

      for (let lat = -80; lat <= 80; lat += 4) {
        const rotated = rotatePoint(spherePoint(lon, lat), rotationY, rotationX);
        const projected = projectPoint(rotated);

        points.push({
          x: projected.x,
          y: projected.y,
          visible: rotated.z > 0.02,
        });
      }

      drawProjectedLine(points, "rgba(244, 236, 221, 0.14)", 1);
    }

    for (let lat = -60; lat <= 60; lat += 15) {
      const points = [];

      for (let lon = -180; lon <= 180; lon += 4) {
        const rotated = rotatePoint(spherePoint(lon, lat), rotationY, rotationX);
        const projected = projectPoint(rotated);

        points.push({
          x: projected.x,
          y: projected.y,
          visible: rotated.z > 0.02,
        });
      }

      drawProjectedLine(points, "rgba(244, 236, 221, 0.1)", 1);
    }
  }

  function renderLand(rotationY, rotationX) {
    landDots.forEach((dot) => {
      const rotated = rotatePoint(spherePoint(dot.lon, dot.lat), rotationY, rotationX);

      if (rotated.z <= 0.02) {
        return;
      }

      const projected = projectPoint(rotated);
      const size = 1 + rotated.z * 2.1;
      const alpha = 0.22 + rotated.z * 0.68;
      const color = dot.hue === 0
        ? `rgba(255, 111, 60, ${alpha})`
        : `rgba(99, 212, 196, ${alpha})`;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(projected.x, projected.y, size, 0, tau);
      ctx.fill();
    });
  }

  function renderOrbit(progress) {
    const orbitRotation = progress * Math.PI * 1.6 - 0.55;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(orbitRotation);
    ctx.strokeStyle = "rgba(244, 236, 221, 0.18)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.34, radius * 0.5, Math.PI / 5, 0, tau);
    ctx.stroke();

    const markerAngle = progress * tau;
    const markerX = Math.cos(markerAngle) * radius * 1.34;
    const markerY = Math.sin(markerAngle) * radius * 0.5;

    ctx.fillStyle = "rgba(99, 212, 196, 0.9)";
    ctx.beginPath();
    ctx.arc(markerX, markerY, 5.5, 0, tau);
    ctx.fill();
    ctx.restore();
  }

  function renderMarkets(rotationY, rotationX, progress) {
    labelNodes.forEach((market, index) => {
      const rotated = rotatePoint(spherePoint(market.lon, market.lat), rotationY, rotationX);
      const projected = projectPoint(rotated);

      if (rotated.z <= 0.08) {
        market.element.style.opacity = "0";
        return;
      }

      const pulse = 1 + Math.sin(progress * tau * 2 + index) * 0.5;
      const ringRadius = 8 + pulse * 4;

      ctx.strokeStyle = market.color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(projected.x, projected.y, ringRadius, 0, tau);
      ctx.stroke();

      ctx.fillStyle = market.color;
      ctx.beginPath();
      ctx.arc(projected.x, projected.y, 4.2, 0, tau);
      ctx.fill();

      market.element.style.opacity = String(clamp(rotated.z + 0.25, 0, 1));
      market.element.style.transform = `translate(${projected.x}px, ${projected.y - 18}px) translate(-50%, -100%) scale(${0.82 + rotated.z * 0.28})`;
    });
  }

  function renderGlobe(progress) {
    if (!ctx || !width || !height) {
      return;
    }

    ctx.clearRect(0, 0, width, height);

    const rotationY = progress * Math.PI * 2.4 + 0.72;
    const rotationX = -0.42 + Math.sin(progress * Math.PI) * 0.08;

    const glow = ctx.createRadialGradient(
      centerX - radius * 0.4,
      centerY - radius * 0.4,
      radius * 0.2,
      centerX,
      centerY,
      radius * 1.9
    );
    glow.addColorStop(0, `rgba(99, 212, 196, ${0.18 + progress * 0.08})`);
    glow.addColorStop(0.4, `rgba(255, 111, 60, ${0.1 + (1 - progress) * 0.1})`);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 1.95, 0, tau);
    ctx.fill();

    ctx.fillStyle = "rgba(0, 0, 0, 0.26)";
    ctx.beginPath();
    ctx.ellipse(centerX, centerY + radius * 1.16, radius * 0.92, radius * 0.24, 0, 0, tau);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, tau);
    ctx.clip();

    const sphereGradient = ctx.createLinearGradient(
      centerX - radius,
      centerY - radius,
      centerX + radius,
      centerY + radius
    );
    sphereGradient.addColorStop(0, "#18384c");
    sphereGradient.addColorStop(0.45, "#0d1822");
    sphereGradient.addColorStop(1, "#05090d");
    ctx.fillStyle = sphereGradient;
    ctx.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);

    const sheen = ctx.createRadialGradient(
      centerX - radius * 0.34,
      centerY - radius * 0.46,
      radius * 0.08,
      centerX,
      centerY,
      radius * 1.28
    );
    sheen.addColorStop(0, "rgba(255, 255, 255, 0.22)");
    sheen.addColorStop(0.42, "rgba(99, 212, 196, 0.1)");
    sheen.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);

    renderGrid(rotationY, rotationX);
    renderLand(rotationY, rotationX);
    ctx.restore();

    renderOrbit(progress);
    renderMarkets(rotationY, rotationX, progress);

    ctx.strokeStyle = "rgba(244, 236, 221, 0.24)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, tau);
    ctx.stroke();
  }

  function getStoryProgress() {
    const rect = storyTrack.getBoundingClientRect();
    const maxScroll = storyTrack.offsetHeight - window.innerHeight;

    if (maxScroll <= 0) {
      return 0;
    }

    return Math.min(1, Math.max(0, -rect.top / maxScroll));
  }

  function updateStoryState(progress) {
    scrollProgress = progress;
    root.style.setProperty("--story-progress", progress.toFixed(4));

    const step = Math.min(storyPanels.length - 1, Math.floor(progress * storyPanels.length));

    storyPanels.forEach((panel, index) => {
      panel.classList.toggle("is-active", index === step);
    });

    storyDots.forEach((dot, index) => {
      dot.classList.toggle("is-active", index === step);
    });

    renderGlobe(progress);
  }

  function handleScroll() {
    if (ticking) {
      return;
    }

    ticking = true;
    window.requestAnimationFrame(() => {
      updateStoryState(getStoryProgress());
      ticking = false;
    });
  }

  resizeCanvas();
  updateStoryState(getStoryProgress());

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("scroll", handleScroll, { passive: true });
}
