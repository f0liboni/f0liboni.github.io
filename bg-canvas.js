/* ==========================================================================
   Ambient Cloud Topology Canvas (Lightweight, 60fps, Reduced-Motion Aware)
   ========================================================================== */
(() => {
    const canvas = document.getElementById('topology-bg');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let nodes = [];
    let pulses = [];
    const mouse = { x: -9999, y: -9999, active: false };

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        initNodes();
    }

    function initNodes() {
        const count = Math.max(22, Math.min(54, Math.floor((width * height) / 28000)));
        nodes = Array.from({ length: count }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.28,
            vy: (Math.random() - 0.5) * 0.28,
            r: Math.random() * 1.6 + 1.1,
            accent: Math.random() > 0.35 ? 'emerald' : 'sky'
        }));
        pulses = [];
    }

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.active = true;
    }, { passive: true });
    window.addEventListener('mouseleave', () => {
        mouse.active = false;
    });

    resize();

    const maxDist = 165;

    function drawFrame() {
        ctx.clearRect(0, 0, width, height);

        // Move nodes
        for (const n of nodes) {
            if (!prefersReducedMotion) {
                n.x += n.vx;
                n.y += n.vy;
                if (n.x < 0 || n.x > width) n.vx *= -1;
                if (n.y < 0 || n.y > height) n.vy *= -1;
            }
        }

        // Draw edges
        for (let i = 0; i < nodes.length; i++) {
            const a = nodes[i];
            for (let j = i + 1; j < nodes.length; j++) {
                const b = nodes[j];
                const dx = a.x - b.x;
                const dy = a.y - b.y;
                const dist = Math.hypot(dx, dy);

                if (dist < maxDist) {
                    const alpha = (1 - dist / maxDist) * 0.14;
                    ctx.strokeStyle = `rgba(148, 163, 184, ${alpha.toFixed(3)})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();

                    // Occasionally emit a data packet along an active link
                    if (!prefersReducedMotion && pulses.length < 14 && Math.random() < 0.00055) {
                        pulses.push({
                            a,
                            b,
                            t: 0,
                            speed: 0.008 + Math.random() * 0.01,
                            color: Math.random() > 0.4 ? '#34d399' : '#38bdf8'
                        });
                    }
                }
            }

            // Mouse proximity link
            if (mouse.active) {
                const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
                if (md < 180) {
                    const alpha = (1 - md / 180) * 0.24;
                    ctx.strokeStyle = `rgba(52, 211, 153, ${alpha.toFixed(3)})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.stroke();
                }
            }
        }

        // Draw pulses
        for (let i = pulses.length - 1; i >= 0; i--) {
            const p = pulses[i];
            p.t += p.speed;
            if (p.t >= 1) {
                pulses.splice(i, 1);
                continue;
            }
            const px = p.a.x + (p.b.x - p.a.x) * p.t;
            const py = p.a.y + (p.b.y - p.a.y) * p.t;

            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(px, py, 2.2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draw nodes
        for (const n of nodes) {
            ctx.fillStyle = n.accent === 'emerald'
                ? 'rgba(52, 211, 153, 0.48)'
                : 'rgba(56, 189, 248, 0.42)';
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
            ctx.fill();
        }

        if (!prefersReducedMotion) {
            requestAnimationFrame(drawFrame);
        }
    }

    drawFrame();
})();
