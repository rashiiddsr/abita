/**
 * Client-side liveness step machine (face forward · turn left · turn right · face forward). The client only GUIDES;
 * the server re-checks every frame with the same face model for all devices.
 * Counterpart of mobile/lib/face/challenge.dart.
 */
import type { Challenge } from "../types";

export const ChallengeConfig = {
  /** positive yaw = the person turns to THEIR left (raw frame, not mirrored). */
  leftIsPositive: true,
  turnMinDeg: 20,
  centerMaxDeg: 12,
  centerMaxPitchDeg: 18,
  /** other faces only count when nearly as close (width >= 80% of the main face) */
  secondFaceRatio: 0.8,
  minFaceWidth: 0.25,
  /** face brightness (the server rejects < 40 or > 235; slightly stricter here so the user is guided first) */
  minBrightness: 50,
  maxBrightness: 225,
  turnWidthFactor: 0.8,
  centerZone: 0.18,
  centerStableMs: 400,
  turnHoldFrames: 2,
  stepTimeoutMs: 10_000,
};

export type FrameInfo = {
  faces: number; // faces nearly as close as the main face
  yawDeg: number | null;
  pitchDeg: number | null;
  faceWidth: number | null; // 0..1 relative to frame width
  centerOffset: number | null; // distance of the face center from the frame center
  brightness?: number | null; // mean face-area brightness 0..255 (sampled periodically)
  box?: [number, number, number, number]; // face area 0..1: x, y, width, height
};
export const NO_FACE: FrameInfo = { faces: 0, yawDeg: null, pitchDeg: null, faceWidth: null, centerOffset: null };

export type StepUpdate = { kind: "progress" | "done" | "timeout"; hint?: string; progress?: number; capture?: boolean };

const isLeft = (yaw: number) => (ChallengeConfig.leftIsPositive ? yaw >= ChallengeConfig.turnMinDeg : yaw <= -ChallengeConfig.turnMinDeg);
const isRight = (yaw: number) => (ChallengeConfig.leftIsPositive ? yaw <= -ChallengeConfig.turnMinDeg : yaw >= ChallengeConfig.turnMinDeg);

export function generalHint(f: FrameInfo, challenge?: Challenge): string | null {
  if (f.faces === 0) return "Wajah tidak terlihat";
  if (f.faces > 1) return "Pastikan hanya Anda yang paling dekat ke kamera";
  const turning = challenge === "turn_left" || challenge === "turn_right";
  const minW = ChallengeConfig.minFaceWidth * (turning ? ChallengeConfig.turnWidthFactor : 1);
  if ((f.faceWidth ?? 0) < minW) return "Dekatkan wajah ke kamera";
  if (f.brightness != null && f.brightness < ChallengeConfig.minBrightness) return "Cari tempat yang lebih terang";
  if (f.brightness != null && f.brightness > ChallengeConfig.maxBrightness) return "Cahaya terlalu silau, hindari lampu langsung";
  return null;
}

export class StepRunner {
  private stableSince: number | null = null;
  private turnHits = 0;
  constructor(
    public challenge: Challenge,
    public startedAt: number,
  ) {}

  timedOut(now: number) {
    return now - this.startedAt > ChallengeConfig.stepTimeoutMs;
  }

  update(f: FrameInfo, now: number): StepUpdate {
    if (this.timedOut(now)) return { kind: "timeout" };
    const hint = generalHint(f, this.challenge);
    if (hint) {
      this.stableSince = null;
      this.turnHits = 0;
      return { kind: "progress", hint };
    }
    const yaw = f.yawDeg ?? 0;
    if (this.challenge === "center") {
      if (Math.abs(yaw) > ChallengeConfig.centerMaxDeg || Math.abs(f.pitchDeg ?? 0) > ChallengeConfig.centerMaxPitchDeg) {
        this.stableSince = null;
        return { kind: "progress", hint: "Luruskan wajah ke kamera" };
      }
      if ((f.centerOffset ?? 1) > ChallengeConfig.centerZone) {
        this.stableSince = null;
        return { kind: "progress", hint: "Posisikan wajah di tengah bingkai" };
      }
      this.stableSince ??= now;
      const held = now - this.stableSince;
      if (held >= ChallengeConfig.centerStableMs) return { kind: "done", capture: true };
      return { kind: "progress", hint: "Tahan…", progress: held / ChallengeConfig.centerStableMs };
    }
    const ok = this.challenge === "turn_left" ? isLeft(yaw) : isRight(yaw);
    this.turnHits = ok ? this.turnHits + 1 : 0;
    if (this.turnHits >= ChallengeConfig.turnHoldFrames) return { kind: "done", capture: true };
    return { kind: "progress", progress: this.turnHits / ChallengeConfig.turnHoldFrames };
  }
}

export const CHALLENGE_TEXT: Record<Challenge, string> = {
  center: "Hadap ke kamera",
  turn_left: "Toleh ke kiri",
  turn_right: "Toleh ke kanan",
};
