// Built using Hyperiux Vault: https://vault.hyperiux.com
// dk: the drawing lives in ./pixel-fill-core.ts, shared with the About statement on the page
// (src/islands/pixel.ts, js/about.js), which lays the same effect over text that is already there.
// This component keeps the original props and behaviour for anywhere a whole section of it is wanted.

"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { drawFill, makeLayer, clamp01, type FillDirection, type FillLayout, type Segment } from "./pixel-fill-core";

type TextAlign = "left" | "center" | "right";

type PixelTextFillProps = {
  text?: string;
  textColor?: string;
  primaryColor?: string;
  dimColor?: string;
  backgroundColor?: string;
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: number;
  textAlign?: TextAlign;
  maxWidth?: number;
  sectionHeight?: number;
  pixelSize?: number;
  stagger?: number;
  bandFraction?: number;
  effectWidth?: number;
  settleBlend?: number;
  direction?: FillDirection;
  start?: string;
  end?: string;
  id?: string;
  className?: string;
};

const DEFAULT_TEXT = "Build with calm motion.\nKeep the rhythm crisp and clear.\nMake each screen feel alive.\nLet every detail guide focus.";

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  const paragraphs = String(text).split("\n");

  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let line = "";

    if (!words.length) {
      lines.push("");
      continue;
    }

    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }

    if (line) lines.push(line);
  }

  return lines;
}

export default function PixelTextFill({
  text = DEFAULT_TEXT,
  textColor = "#ffffff",
  primaryColor = "#ff5f00",
  dimColor = "#272727",
  backgroundColor = "#101113",
  fontSize = 3.2,
  fontWeight = 500,
  lineHeight = 1.18,
  textAlign = "center",
  maxWidth = 80,
  sectionHeight = 250,
  pixelSize = 3,
  stagger = 32,
  bandFraction = 1.15,
  effectWidth = 1.4,
  settleBlend = 0.45,
  direction = "up",
  start = "top top",
  end = "bottom bottom",
  id = "pixel-text-fill",
  className = "",
}: PixelTextFillProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mediaQuery) return;
    setPrefersReducedMotion(mediaQuery.matches);
    const onReduceMotionChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    mediaQuery.addEventListener?.("change", onReduceMotionChange);
    return () => mediaQuery.removeEventListener?.("change", onReduceMotionChange);
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const look = { pixelSize, stagger, bandFraction, effectWidth, settleBlend, direction };
    let frame: number | null = null;
    let disposed = false;
    let scrollTrigger: ScrollTrigger | null = null;
    let progress = 0;
    let targetProgress = 0;
    let layout: FillLayout | null = null;

    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    const textElement = textRef.current;

    const build = () => {
      if (!canvas || !wrapper || !textElement) return;
      const rect = wrapper.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      if (width < 1 || height < 1) {
        layout = null;
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const styles = window.getComputedStyle(textElement);
      const parsedFontSize = Number.parseFloat(styles.fontSize) || 16;
      const parsedLineHeight = Number.parseFloat(styles.lineHeight);
      const computedLineHeight = Number.isFinite(parsedLineHeight) ? parsedLineHeight : parsedFontSize * lineHeight;
      const font = `${styles.fontStyle} ${styles.fontWeight} ${parsedFontSize}px ${styles.fontFamily}`;
      const letterSpacing = styles.letterSpacing;
      const align = styles.textAlign;
      const hasLetterSpacing = letterSpacing && letterSpacing !== "normal";

      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = font;
      if (hasLetterSpacing && "letterSpacing" in ctx) {
        (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = letterSpacing;
      }

      const lines = wrapLines(ctx, text, width);
      const metrics = ctx.measureText("Hg");
      const ascent = metrics.fontBoundingBoxAscent || parsedFontSize * 0.8;
      const descent = metrics.fontBoundingBoxDescent || parsedFontSize * 0.2;
      const firstBaseline = (computedLineHeight - (ascent + descent)) / 2 + ascent;

      const lineGeometry = lines.map((line, index) => {
        const lineWidth = ctx.measureText(line).width;
        const x = align === "right" ? width - lineWidth : align === "left" || align === "start" ? 0 : (width - lineWidth) / 2;
        return { line, x, baseline: firstBaseline + index * computedLineHeight };
      });

      const chars: Segment[] = [];
      for (const { line, x, baseline } of lineGeometry) {
        let previous = 0;
        for (let index = 0; index < line.length; index += 1) {
          const next = ctx.measureText(line.slice(0, index + 1)).width;
          const character = line[index];
          if (character.trim()) {
            const glyph = ctx.measureText(character);
            const top = baseline - (glyph.actualBoundingBoxAscent || ascent * 0.72) - 1;
            const bottom = baseline + (glyph.actualBoundingBoxDescent || 0) + 1;
            chars.push({ x: x + previous, width: next - previous, top, bottom, height: bottom - top });
          }
          previous = next;
        }
      }

      const paint = (target: HTMLCanvasElement, color: string) => {
        const tctx = target.getContext("2d");
        if (!tctx) return;
        tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        tctx.clearRect(0, 0, width, height);
        tctx.font = font;
        tctx.textBaseline = "alphabetic";
        tctx.fillStyle = color;
        if (hasLetterSpacing && "letterSpacing" in tctx) {
          (tctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = letterSpacing;
        }
        for (const { line, x, baseline } of lineGeometry) tctx.fillText(line, x, baseline);
      };

      const crispDim = makeLayer(width * dpr, height * dpr);
      const crispFill = makeLayer(width * dpr, height * dpr);
      const crispAccent = makeLayer(width * dpr, height * dpr);
      paint(crispDim, dimColor);
      paint(crispFill, textColor);
      paint(crispAccent, primaryColor);

      layout = {
        width, height, dpr, chars, crispDim, crispFill, crispAccent,
        scratch: makeLayer(width * dpr, height * dpr),
        mask: makeLayer(width * dpr, height * dpr),
      };
    };

    const draw = () => {
      frame = null;
      if (layout && canvas) drawFill(canvas, layout, progress, look);
    };

    const schedule = () => {
      if (frame !== null || disposed) return;
      frame = requestAnimationFrame(draw);
    };

    const renderProgress = (nextProgress: number) => {
      targetProgress = clamp01(nextProgress);
      progress = targetProgress;
      schedule();
    };

    const tickProgress = () => {
      if (disposed) return;
      progress += (targetProgress - progress) * 0.18;
      if (Math.abs(targetProgress - progress) < 0.001) progress = targetProgress;
      draw();
      if (progress !== targetProgress) frame = requestAnimationFrame(tickProgress);
    };

    const renderSmoothProgress = (nextProgress: number) => {
      targetProgress = clamp01(nextProgress);
      if (disposed) return;
      if (frame !== null) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tickProgress);
    };

    const init = () => {
      if (disposed) return;
      build();

      if (prefersReducedMotion) {
        progress = 1;
        targetProgress = 1;
        draw();
        return;
      }

      scrollTrigger = ScrollTrigger.create({
        trigger: sectionRef.current,
        start,
        end,
        fastScrollEnd: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => renderSmoothProgress(self.progress),
        onRefresh: (self) => renderProgress(self.progress),
        onEnter: (self) => renderSmoothProgress(self.progress),
        onEnterBack: (self) => renderSmoothProgress(self.progress),
        onLeave: () => renderSmoothProgress(1),
        onLeaveBack: () => renderSmoothProgress(0),
      });

      schedule();
      requestAnimationFrame(() => ScrollTrigger.refresh());
    };

    if (document.fonts?.ready) document.fonts.ready.then(init);
    else init();

    const observer = new ResizeObserver(() => {
      build();
      schedule();
      ScrollTrigger.refresh();
    });
    if (wrapper) observer.observe(wrapper);

    return () => {
      disposed = true;
      observer.disconnect();
      scrollTrigger?.kill();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [bandFraction, dimColor, direction, end, effectWidth, lineHeight, pixelSize, prefersReducedMotion, primaryColor, settleBlend, stagger, start, text, textColor]);

  return (
    <section
      id={id}
      ref={sectionRef}
      className={`relative w-full ${className}`}
      style={{ backgroundColor, height: `${sectionHeight}vh` }}
    >
      <div className="sticky top-0 flex h-screen w-full items-center overflow-hidden px-0">
        <div ref={wrapperRef} className="relative z-10 mx-auto" style={{ width: `${maxWidth}%`, maxWidth: "none", margin: "0 auto" }}>
          <p
            ref={textRef}
            className="m-0 text-transparent"
            style={{ fontSize: `clamp(2.5rem, ${fontSize}vw, 16rem)`, fontWeight, lineHeight, textAlign, whiteSpace: "pre-line" }}
          >
            {text}
          </p>
          <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
        </div>
      </div>
    </section>
  );
}
