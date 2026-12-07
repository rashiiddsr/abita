/**
 * Front camera + MediaPipe Face Landmarker (in the browser) to guide head movements.
 * Frames analyzed & sent to the server are raw (not mirrored); the preview is mirrored via CSS.
 */
import { FaceLandmarker, FilesetResolver, type FaceLandmarkerResult } from "@mediapipe/tasks-vision";
import { ChallengeConfig, NO_FACE, type FrameInfo } from "./challenge";

const ASSETS = `${import.meta.env.BASE_URL}mediapipe`;
let landmarker: Promise<FaceLandmarker> | null = null;

function loadLandmarker(): Promise<FaceLandmarker> {
  landmarker ??= (async () => {
    const fileset = await FilesetResolver.forVisionTasks(`${ASSETS}/wasm`);
    const make = (delegate: "GPU" | "CPU") =>
      FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${ASSETS}/face_landmarker.task`, delegate },
        runningMode: "VIDEO",
        numFaces: 2,
      });
    try {
      return await make("GPU");
    } catch {
      return make("CPU");
    }
  })().catch((e) => {
    landmarker = null;
    throw e;
  });
  return landmarker;
}

/**
 * Download & prepare the scanner engine in the background (e.g. from Home) so the attendance button is ready immediately.
 * Skipped when "Hemat Data" (Data Saver) is on; safe to call repeatedly (one shared instance).
 */
export function preloadFaceEngine() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return;
  void loadLandmarker().catch(() => undefined);
}

/** 478-landmark indices: 1 = nose tip, 33 & 263 = outer eye corners. */
function analyze(res: FaceLandmarkerResult): FrameInfo {
  const all = res.faceLandmarks;
  if (!all.length) return NO_FACE;
  // main face = widest (closest); background faces only count when nearly as close
  const spans = all.map((pts) => Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x)));
  const main = spans.indexOf(Math.max(...spans));
  const lm = all[main];
  let minX = 1,
    maxX = 0,
    minY = 1,
    maxY = 0;
  for (const p of lm) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  const w = lm[263].x - lm[33].x;
  const ratio = Math.abs(w) < 1e-6 ? 0.5 : (lm[1].x - lm[33].x) / w;
  const deg = (Math.atan((ratio - 0.5) / 0.39) * 180) / Math.PI;
  // rough pitch from the nose position relative to eyes-chin
  const eyeY = (lm[33].y + lm[263].y) / 2;
  const pitchRatio = (lm[1].y - eyeY) / Math.max(1e-6, lm[152].y - eyeY);
  const pitch = (pitchRatio - 0.42) * 90;
  const cx = (minX + maxX) / 2 - 0.5,
    cy = (minY + maxY) / 2 - 0.5;
  return {
    faces: spans.filter((s) => s >= spans[main] * ChallengeConfig.secondFaceRatio).length,
    yawDeg: ChallengeConfig.leftIsPositive ? deg : -deg,
    pitchDeg: pitch,
    faceWidth: maxX - minX,
    centerOffset: Math.max(Math.abs(cx), Math.abs(cy)),
    box: [minX, minY, maxX - minX, maxY - minY],
  };
}

export class FaceEngine {
  video: HTMLVideoElement;
  private stream: MediaStream | null = null;
  private raf = 0;
  private lastTime = -1;
  private canvas = document.createElement("canvas");
  private probe = document.createElement("canvas");
  private frames = 0;
  private bright: number | null = null;
  private stopped = false;
  onFrame: ((info: FrameInfo) => void) | null = null;

  constructor() {
    const v = document.createElement("video");
    v.setAttribute("playsinline", "");
    v.muted = true;
    v.autoplay = true;
    v.className = "h-full w-full object-cover -scale-x-100";
    this.video = v;
  }

  /** `onCamera` is called as soon as the camera image shows, before the model finishes loading. */
  async start(onCamera?: () => void) {
    if (!window.isSecureContext) throw new Error("Kamera butuh koneksi aman (HTTPS) atau localhost.");
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("Perangkat ini tidak mendukung kamera di browser.");
    const lm = loadLandmarker();
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } } });
    } catch (e) {
      const name = (e as DOMException)?.name;
      throw new Error(name === "NotAllowedError" ? "Izin kamera ditolak. Izinkan kamera untuk situs ini di pengaturan browser." : "Kamera tidak bisa dibuka. Tutup aplikasi lain yang memakai kamera lalu coba lagi.");
    }
    if (this.stopped) return this.stop();
    this.video.srcObject = this.stream;
    await this.video.play().catch(() => undefined);
    if (this.video.readyState < 2) await new Promise((r) => this.video.addEventListener("loadeddata", r, { once: true }));
    if (this.stopped) return;
    onCamera?.();
    const model = await lm;
    if (this.stopped) return;
    const loop = () => {
      const v = this.video;
      if (v.readyState >= 2 && v.currentTime !== this.lastTime) {
        this.lastTime = v.currentTime;
        try {
          const info = analyze(model.detectForVideo(v, performance.now()));
          // face brightness is computed every 6 frames (enough for hints, saves CPU on low-end phones)
          if (info.box) {
            if (this.bright === null || ++this.frames % 6 === 0) this.bright = this.brightness(info.box);
            info.brightness = this.bright;
          }
          this.onFrame?.(info);
        } catch {
          /* frame skipped */
        }
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** Mean face-area brightness (0..255) from a small 24x24 crop. */
  private brightness([x, y, w, h]: [number, number, number, number]): number | null {
    const v = this.video;
    const c = this.probe;
    c.width = c.height = 24;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx || !v.videoWidth) return null;
    ctx.drawImage(v, x * v.videoWidth, y * v.videoHeight, w * v.videoWidth, h * v.videoHeight, 0, 0, 24, 24);
    const d = ctx.getImageData(0, 0, 24, 24).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    return sum / (d.length / 4);
  }

  /** Current raw frame as JPEG. */
  grab(quality = 0.85): Promise<Blob> {
    const v = this.video;
    const c = this.canvas;
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("Gagal mengambil foto."))), "image/jpeg", quality));
  }

  stop() {
    this.stopped = true;
    cancelAnimationFrame(this.raf);
    this.onFrame = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
  }
}
