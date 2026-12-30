import { useEffect, useRef } from "react";
import { useMediaQuery } from "../../lib/use-media-query";
import { selectedConversation, useMindStore } from "../../stores/mind-store";
import { useCompanion } from "./preference";
import { Hollow, Wander, perimeter, type Pose } from "./runtime.js";
import "./hollow.css";

type Activity = "idle" | "think" | "reply" | "stopped" | "error";

function activity(state: ReturnType<typeof useMindStore.getState>): Activity {
  const status = state.generationState;
  if (status !== "connecting" && status !== "generating") return status;
  const last = selectedConversation(state)?.messages.at(-1);
  if (last?.role !== "assistant" || last.status !== "streaming") return "idle";
  return last.content.length ? "reply" : "think";
}

export function HollowCompanion() {
  const mode = useCompanion(s => s.mode);
  const section = useMindStore(s => s.section);
  const ready = useMindStore(s => s.preferences.onboardingComplete);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const compact = useMediaQuery("(max-width: 700px), (max-height: 580px)");
  const free = mode === "free" && !reduced && !compact;
  if (!ready || mode === "off" || (section !== "home" && section !== "conversations")) return null;
  return <CompanionCanvas key={section} free={free} reduced={reduced} />;
}

function CompanionCanvas({ free, reduced }: { free: boolean; reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const signal = useMindStore(activity);
  const conversation = useMindStore(s => s.selectedConversationId);
  const latest = useRef(signal);
  useEffect(() => { latest.current = signal; }, [signal]);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx || typeof ResizeObserver === "undefined") return;
    const pointer = free ? Hollow.pointer() : undefined;
    const root = canvas.closest(".app-shell")!;
    let agent: ReturnType<typeof Wander.create> | undefined;
    let layout: { width: number; left: number; top: number; dock: number; bottom: number } | undefined;
    let dirty = true, frame = 0, previous = 0, clock = 0, quiet = 0, typing = 0;
    let blocked = true, lastSignal = latest.current, reaction = 0, moving = false;
    let pose: Pose = "idle", weights = Hollow.weights(pose), origin = weights, changed = 0;
    const size = 48;
    let returnAt = -1;
    let drawn = "", geometry = "", returned = -1;
    const invalidate = () => { dirty = true; };
    let observed: Element[] = [];
    const resize = new ResizeObserver(invalidate);
    const observer = new MutationObserver(invalidate);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["inert","open"] });

    function measure() {
      dirty = false;
      const composer = root.querySelector(".home-composer,.composer");
      const panel = root.querySelector(".home-hero,.conversation-main");
      const viewport = root.querySelector(".home-screen,.conversation-main");
      blocked = true;
      if (!composer || !panel || !viewport || canvas.closest("[inert]") ||
        document.querySelector('[role="dialog"],[role="alertdialog"],.context-panel,.select-positioner')) return;

      const header = panel.querySelector(".conversation-header");
      const targets = header ? [composer,panel,viewport,header] : [composer,panel,viewport];
      if (targets.length !== observed.length || targets.some((el,i) => el !== observed[i])) {
        resize.disconnect();
        observed = targets;
        for (const el of targets) resize.observe(el);
      }
      const box = composer.getBoundingClientRect();
      const bounds = panel.getBoundingClientRect();
      const clip = viewport.getBoundingClientRect();
      const top = (header?.getBoundingClientRect().bottom ?? bounds.top) + 2;
      const bottom = box.top;
      if (bottom - size < clip.top || bottom + 10 > clip.bottom || box.width < 105) return;
      const left = bounds.left + 4;
      const width = bounds.width - 8;
      const dock = box.right - Math.min(82,box.width*.2) - left;
      const height = bottom - top;
      const safe = free && width >= size*4 && height >= size*3 && top >= clip.top &&
        dock > size+.24*(width-2*size) && dock < width-size;
      if (!safe) agent = undefined;
      else if (!agent || layout?.width !== width || layout.left !== left || layout.top !== top || layout.bottom !== bottom || layout.dock !== dock) {
        agent = Wander.create(Math.random, perimeter(width,height,dock,size));
      }
      layout = { width, left, top, dock, bottom };
      blocked = false;
    }

    function paint(now: number) {
      frame = requestAnimationFrame(paint);
      if (!dirty && previous && now-previous < (reduced ? 100 : 32)) return;
      const dt = previous ? Math.min(.1,(now-previous)/1000) : 0;
      previous = now;
      if (dirty) measure();
      canvas.hidden = blocked;
      if (blocked || !layout) return;
      clock += dt;
      quiet += dt;
      const event = latest.current;
      if (lastSignal !== event) {
        lastSignal = event;
        quiet = 0;
        typing = 0;
        reaction = event === "error" || event === "stopped" ? 1.3 : 0;
      }
      const generating = event === "think" || event === "reply";
      if (generating) quiet = 0;
      typing = Math.max(0,typing-dt);
      reaction = Math.max(0,reaction-dt);
      let x = layout.left + layout.dock, y = layout.bottom, angle = 0, mirror = 1;
      let motion: ReturnType<typeof Hollow.motion>;
      if (moving && agent && quiet < 8 && returnAt < 0) returnAt = clock;
      const fading = returnAt >= 0 && clock - returnAt < .12;
      if (agent && (quiet >= 8 || fading)) {
        moving = true;
        if (!fading) agent.tick(dt);
        const state = agent.view();
        x = layout.left + state.point.x;
        y = layout.top + state.point.y;
        angle = state.point.angle;
        mirror = state.mirror;
        motion = state.pose;
        canvas.dataset.state = state.phase;
      } else {
        if (moving) {
          agent = undefined;
          dirty = true;
          moving = false;
          returnAt = -1;
          drawn = "";
          returned = clock;
        }
        const next: Pose = generating ? event : typing || reaction ? "listen" :
          quiet >= 60 ? "sleep" : quiet >= 40 ? "drowsy" : "idle";
        if (pose !== next) {
          pose = next;
          origin = weights;
          changed = clock;
        }
        weights = Hollow.blend(origin,Hollow.weights(pose),reduced ? 1 : (clock-changed)/.38);
        motion = Hollow.motion(clock,weights,reduced);
        if (!reduced && reaction && event === "error") motion.angle = .22;
        canvas.dataset.state = reaction ? event : pose;
      }
      if (reduced && drawn === canvas.dataset.state && !dirty &&
          geometry === [x,y].join(",")) return;
      drawn = canvas.dataset.state ?? "";
      geometry = [x,y].join(",");
      canvas.style.opacity = String(fading ? Math.max(0,1-(clock-returnAt)/.12) :
        moving || reduced ? 1 : Math.min(1,(clock-returned)/.18));
      pointer?.glance(motion, x, y, angle, mirror, size, dt);
      const anchor = Hollow.draw(ctx!,size,motion);
      canvas.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) +
        "px) rotate(" + angle + "rad) scaleX(" + mirror + ") translate(-50%,-" + anchor + "px)";
    }
    function writing(e: Event) {
      if (e.target instanceof HTMLTextAreaElement && e.target.closest(".composer,.home-composer")) {
        typing = 3.2;
        reaction = quiet = 0;
      }
    }
    function sync() {
      cancelAnimationFrame(frame);
      previous = 0;
      dirty = true;
      if (!document.hidden && document.hasFocus()) frame = requestAnimationFrame(paint);
    }
    document.addEventListener("input",writing);
    document.addEventListener("scroll",invalidate,true);
    document.addEventListener("visibilitychange",sync);
    window.addEventListener("resize",invalidate);
    window.addEventListener("focus",sync);
    window.addEventListener("blur",sync);
    sync();
    return () => {
      cancelAnimationFrame(frame);
      pointer?.dispose();
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("input",writing);
      document.removeEventListener("scroll",invalidate,true);
      document.removeEventListener("visibilitychange",sync);
      window.removeEventListener("resize",invalidate);
      window.removeEventListener("focus",sync);
      window.removeEventListener("blur",sync);
    };
  }, [free,reduced,conversation]);
  return <canvas hidden ref={ref} aria-hidden="true" className={"hollow-companion" + (free ? " hollow-free" : "")} />;
}
