'use client';

// ── DEMO-ONLY: transparent PNG export. Safe to delete this whole file. ──
// To remove: delete this file + the <ExportPngButton/> line in CanvasV2.tsx.

import { useEffect, useState } from 'react';
import { toPng } from 'html-to-image';
import { Panel, getNodesBounds, getViewportForBounds, useReactFlow } from '@xyflow/react';

const PAD = 40;

export function ExportPngButton() {
  const { getNodes } = useReactFlow();
  const [busy, setBusy] = useState(false);

  // DEMO-ONLY: only surface the button when `?demo` is in the URL.
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(new URLSearchParams(window.location.search).has('demo'));
  }, []);
  if (!show) return null;

  const onExport = async () => {
    const nodes = getNodes();
    if (nodes.length === 0) return;
    setBusy(true);
    try {
      const bounds = getNodesBounds(nodes);
      const width = Math.round(bounds.width + PAD * 2);
      const height = Math.round(bounds.height + PAD * 2);
      const viewport = getViewportForBounds(bounds, width, height, 1, 1, 0);

      const el = document.querySelector<HTMLElement>('.react-flow__viewport');
      if (!el) return;

      // FlowEdge styles its stroke via the `.flow-edge` class, which
      // html-to-image drops when cloning the SVG. Bake the resolved stroke
      // inline so the paths survive the capture; restored in `finally`.
      const edgePaths = Array.from(el.querySelectorAll<SVGPathElement>('path.flow-edge'));
      const savedStyles = edgePaths.map((p) => p.getAttribute('style'));
      for (const p of edgePaths) {
        const cs = getComputedStyle(p);
        p.style.stroke = cs.stroke;
        p.style.strokeWidth = cs.strokeWidth;
        p.style.strokeDasharray = cs.strokeDasharray;
      }

      const opts = {
        // no backgroundColor → real alpha channel, no chroma-keying
        pixelRatio: 3,
        width,
        height,
        style: {
          width: `${width}px`,
          height: `${height}px`,
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
        },
      };

      // First pass primes the SVG/edge layer; html-to-image often omits it
      // on the first render. The second pass is the one we keep.
      await toPng(el, opts);
      const dataUrl = await toPng(el, opts);

      // Restore the edge paths to their class-driven styling.
      edgePaths.forEach((p, i) => {
        const s = savedStyles[i];
        if (s) p.setAttribute('style', s);
        else p.removeAttribute('style');
      });

      const a = document.createElement('a');
      a.setAttribute('download', 'canvas.png');
      a.setAttribute('href', dataUrl);
      a.click();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel position="top-right">
      <button
        onClick={onExport}
        disabled={busy}
        className="rounded-md border border-base-300 bg-white/90 px-3 py-1.5 text-xs font-medium text-base-700 shadow-sm hover:bg-white disabled:opacity-50"
      >
        {busy ? 'Exporting…' : 'Export PNG'}
      </button>
    </Panel>
  );
}
