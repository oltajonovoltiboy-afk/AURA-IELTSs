import React, { useEffect, useRef } from 'react';

export default function NeuralRobotCanvas({
  mode = 'IDLE', // BOOTING | IDLE | SPEAKING | LISTENING | ANALYZING
  audioLevel = 0,
  size = 290,
}) {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const bootProgressRef = useRef(mode === 'BOOTING' ? 0.05 : 1);

  useEffect(() => {
    const handleMouseMove = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      mouseRef.current.targetX = nx;
      mouseRef.current.targetY = ny;
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    // Fibonacci sphere points
    const numPoints = 140;
    const points = [];
    const phi = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < numPoints; i++) {
      const y = 1 - (i / (numPoints - 1)) * 2;
      const radiusAtY = Math.sqrt(1 - y * y);
      const theta = phi * i;
      points.push({
        x: Math.cos(theta) * radiusAtY,
        y,
        z: Math.sin(theta) * radiusAtY,
      });
    }

    let animId;
    let time = 0;

    const render = () => {
      time += mode === 'ANALYZING' ? 0.055 : 0.018;
      bootProgressRef.current += (1 - bootProgressRef.current) * 0.045;

      mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.07;
      mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.07;

      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;

      // Palette based on state
      let primary = [34, 211, 238]; // Cyan
      let secondary = [139, 92, 246]; // Violet
      if (mode === 'SPEAKING') {
        primary = [56, 189, 248];
        secondary = [168, 85, 247];
      } else if (mode === 'LISTENING') {
        primary = [16, 185, 129];
        secondary = [34, 211, 238];
      } else if (mode === 'ANALYZING') {
        primary = [245, 158, 11];
        secondary = [139, 92, 246];
      }

      const scaleFactor = bootProgressRef.current;
      const reactiveBoost = 1 + audioLevel * 0.24;
      const baseRadius = size * 0.29 * scaleFactor * reactiveBoost;

      // Ambient radial aura
      const aura = ctx.createRadialGradient(cx, cy, baseRadius * 0.1, cx, cy, size * 0.48);
      aura.addColorStop(0, `rgba(${primary[0]}, ${primary[1]}, ${primary[2]}, ${0.22 + audioLevel * 0.2})`);
      aura.addColorStop(0.55, `rgba(${secondary[0]}, ${secondary[1]}, ${secondary[2]}, 0.08)`);
      aura.addColorStop(1, 'rgba(5, 5, 7, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // Outer kinetic gyroscope rings
      ctx.save();
      ctx.translate(cx + mouseRef.current.x * 8, cy + mouseRef.current.y * 8);
      ctx.rotate(time * 0.4);
      ctx.strokeStyle = `rgba(${primary[0]}, ${primary[1]}, ${primary[2]}, 0.24)`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([12, 18, 4, 18]);
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius * 1.28, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(-time * 0.85);
      ctx.strokeStyle = `rgba(${secondary[0]}, ${secondary[1]}, ${secondary[2]}, 0.28)`;
      ctx.setLineDash([28, 22]);
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius * 1.14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 3D Neural Sphere rotation
      const rotY = time * 0.65 + mouseRef.current.x * 0.55;
      const rotX = Math.sin(time * 0.35) * 0.25 - mouseRef.current.y * 0.45;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const projected = points.map((p, idx) => {
        const ripple =
          mode === 'SPEAKING' || mode === 'LISTENING'
            ? 1 + Math.sin(time * 6 + idx * 0.3) * audioLevel * 0.16
            : 1;

        let x = p.x * ripple;
        let y = p.y * ripple;
        let z = p.z * ripple;

        // Rotate Y
        const x1 = x * cosY - z * sinY;
        const z1 = z * cosY + x * sinY;
        // Rotate X
        const y2 = y * cosX - z1 * sinX;
        const z2 = z1 * cosX + y * sinX;

        const perspective = 2.6 / (2.6 - z2);
        return {
          sx: cx + x1 * baseRadius * perspective,
          sy: cy + y2 * baseRadius * perspective,
          z: z2,
          alpha: Math.max(0.15, (z2 + 1.2) / 2.2),
        };
      });

      // Neural synaptic connections
      ctx.lineWidth = 0.65;
      for (let i = 0; i < projected.length; i += 2) {
        const a = projected[i];
        if (a.z < -0.25) continue;
        for (let j = i + 1; j < projected.length; j += 5) {
          const b = projected[j];
          if (b.z < -0.25) continue;
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const dist = Math.hypot(dx, dy);
          if (dist < baseRadius * 0.46) {
            const lineAlpha = (1 - dist / (baseRadius * 0.46)) * 0.28 * a.alpha;
            ctx.strokeStyle = `rgba(${primary[0]}, ${primary[1]}, ${primary[2]}, ${lineAlpha})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      // Render nodes
      projected.forEach((pt) => {
        const dotSize = pt.z > 0 ? 2.1 : 1.1;
        ctx.fillStyle =
          pt.z > 0.25
            ? `rgba(${primary[0]}, ${primary[1]}, ${primary[2]}, ${pt.alpha * 0.9})`
            : `rgba(${secondary[0]}, ${secondary[1]}, ${secondary[2]}, ${pt.alpha * 0.55})`;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, dotSize, 0, Math.PI * 2);
        ctx.fill();
      });

      // Central AI Optic Visor / Core
      const eyeX = cx + mouseRef.current.x * 14;
      const eyeY = cy + mouseRef.current.y * 10;
      const visorWidth = baseRadius * 0.76;
      const visorHeight = baseRadius * (0.24 + audioLevel * 0.16);

      ctx.save();
      ctx.fillStyle = 'rgba(5, 6, 12, 0.85)';
      ctx.strokeStyle = `rgba(${primary[0]}, ${primary[1]}, ${primary[2]}, 0.75)`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(eyeX - visorWidth / 2, eyeY - visorHeight / 2, visorWidth, visorHeight, 999);
      ctx.fill();
      ctx.stroke();

      // Equalizer bars inside visor
      const barCount = 9;
      const barSpacing = (visorWidth * 0.72) / barCount;
      for (let b = 0; b < barCount; b++) {
        const distCenter = Math.abs(b - (barCount - 1) / 2);
        const wave = Math.abs(Math.sin(time * 5.2 + b * 0.7));
        const activeAmp = mode === 'IDLE' ? 0.25 : 0.35 + audioLevel * 0.85;
        const barH = Math.max(3, visorHeight * 0.68 * wave * activeAmp * (1 - distCenter * 0.1));
        const bx = eyeX - ((barCount - 1) * barSpacing) / 2 + b * barSpacing;
        ctx.fillStyle = `rgb(${primary[0]}, ${primary[1]}, ${primary[2]})`;
        ctx.beginPath();
        ctx.roundRect(bx - 1.5, eyeY - barH / 2, 3, barH, 2);
        ctx.fill();
      }
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [mode, audioLevel, size]);

  return (
    <div className="relative flex items-center justify-center select-none">
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className="drop-shadow-[0_0_35px_rgba(34,211,238,0.22)]"
      />
    </div>
  );
}
