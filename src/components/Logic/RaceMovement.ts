import { Container, Assets } from 'pixi.js';
import { UI_POS } from '../constants/Positions';
import { createSpriteFromLoadedAssets } from '../commons';

export type StartRaceFn = (winOrder?: number[]) => void;

interface RaceState {
    isRacing: boolean;
    startTimestamp: number | null;
    durationsMsByRow: number[]; // per track index, ms to finish
    initialXByRow: number[]; // absolute x of tortoise button at race start
    targetXByRow: number[]; // absolute x where tortoise should stop
    rafId: number | null;
    tempWinOrder: number[];
    finishedByRow: boolean[];
    animByRow: any[];
}

const DEFAULT_BASE_DURATION_MS = 3500;
const DEFAULT_DELTA_PER_POSITION_MS = 700;
const ANIM_SPEED_MIN = 0.6;
const ANIM_SPEED_MAX = 1.6;

function shuffleArray<T>(arr: T[]): T[] {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// Computes the end x (absolute) where a tortoise should stop for a given track
function computeFinishXForRow(appWidth: number, raceTracks: Container[], row: number): number {
    const trackButton = raceTracks[row].children[0] as any; // button container
    const trackCenterX = trackButton.x;
    const trackHalfWidth = trackButton.width / 2;
    const tortoiseHalfWidth = (appWidth * UI_POS.TORTOISE_WIDTH_RATIO) / 2;
    const finishAtRightEdge = trackCenterX + trackHalfWidth - tortoiseHalfWidth;
    return finishAtRightEdge;
}

function gatherInitialXForRow(raceContainer: Container, row: number): number {
    // tortoises are containers whose first child is the button positioned absolutely.
    const tortoiseContainer = (raceContainer as any).tortoises[row] as Container;
    const tortoiseButton = tortoiseContainer.children[0] as any;
    return tortoiseButton.x + tortoiseContainer.x; // absolute x
}

function applyTortoiseOffset(raceContainer: Container, row: number, absoluteX: number) {
    // Move the tortoise by setting its container.x so that the child's absolute x reaches target
    const tortoiseContainer = (raceContainer as any).tortoises[row] as Container;
    const tortoiseButton = tortoiseContainer.children[0] as any;
    const currentAbsoluteChildX = tortoiseButton.x + tortoiseContainer.x;
    const deltaNeeded = absoluteX - currentAbsoluteChildX;
    tortoiseContainer.x += deltaNeeded;
}

export function attachRaceMovement(raceContainer: Container, appWidth: number, appHeight: number) {
    const state: RaceState = {
        isRacing: false,
        startTimestamp: null,
        durationsMsByRow: [],
        initialXByRow: [],
        targetXByRow: [],
        rafId: null,
        tempWinOrder: [],
        finishedByRow: [],
        animByRow: [],
    };

    const totalTracks: number = ((raceContainer as any).tortoises as Container[]).length;

    const recomputeTargets = (newWidth: number, _newHeight: number) => {
        // Recompute finish targets on resize
        const raceTracks: Container[] = (raceContainer as any).raceTracks as Container[];
        state.targetXByRow = [];
        for (let i = 0; i < totalTracks; i++) {
            state.targetXByRow[i] = computeFinishXForRow(newWidth, raceTracks, i);
        }
    };

    const prepareInitials = () => {
        state.initialXByRow = [];
        for (let i = 0; i < totalTracks; i++) {
            state.initialXByRow[i] = gatherInitialXForRow(raceContainer, i);
        }
    };

    const ensureTargets = () => {
        if (!state.targetXByRow || state.targetXByRow.length === 0) {
            recomputeTargets(appWidth, appHeight);
        }
    };

    const stopRace = () => {
        if (state.rafId != null) {
            cancelAnimationFrame(state.rafId);
            state.rafId = null;
        }
        state.isRacing = false;
        state.startTimestamp = null;
        // revert textures back to static tortoise
        for (let row = 0; row < totalTracks; row++) {
            const tortoiseContainer = (raceContainer as any).tortoises[row] as Container;
            const tortoiseButton = tortoiseContainer.children[0] as any;
            if (tortoiseButton && tortoiseButton.setTexture) {
                tortoiseButton.setTexture(Assets.get('tortoise'));
            }
        }
        // clear animation references
        state.animByRow = [];
        state.finishedByRow = [];
        const btn = (raceContainer as any).startRaceButton as Container | undefined;
        if (btn && (btn as any).setDisabled) {
            (btn as any).setDisabled(false);
        }
    };

    const tick = (timestamp: number) => {
        if (!state.startTimestamp) state.startTimestamp = timestamp;
        const elapsed = timestamp - state.startTimestamp;

        let allFinished = true;
        for (let row = 0; row < totalTracks; row++) {
            const duration = state.durationsMsByRow[row];
            const t = Math.min(1, duration > 0 ? elapsed / duration : 1);
            // Ease in-out cubic for smoother motion
            const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
            const startX = state.initialXByRow[row];
            const endX = state.targetXByRow[row];
            const currentX = startX + (endX - startX) * ease;
            applyTortoiseOffset(raceContainer, row, currentX);
            if (t < 1) {
                allFinished = false;
            } else if (!state.finishedByRow[row]) {
                // Mark finished and stop this row's animation
                state.finishedByRow[row] = true;
                const anim = state.animByRow[row];
                if (anim && typeof anim.stop === 'function') {
                    anim.stop();
                }
            }
        }

        if (!allFinished) {
            state.rafId = requestAnimationFrame(tick);
        } else {
            stopRace();
        }
    };

    const startRace: StartRaceFn = (winOrder?: number[]) => {
        if (state.isRacing) return;

        ensureTargets();
        prepareInitials();

        // Temporary win array if not provided
        const indices: number[] = [];
        for (let i = 0; i < totalTracks; i++) indices.push(i);
        const defaultOrder = shuffleArray(indices);
        state.tempWinOrder = winOrder && winOrder.length === totalTracks ? winOrder.slice() : defaultOrder;

        // Map finish order to durations: earlier finishes get shorter durations
        // durationsByRow[rowIndex] = some duration
        const durationsByRow: number[] = new Array(totalTracks).fill(DEFAULT_BASE_DURATION_MS + DEFAULT_DELTA_PER_POSITION_MS * (totalTracks - 1));
        for (let pos = 0; pos < state.tempWinOrder.length; pos++) {
            const row = state.tempWinOrder[pos];
            const jitter = Math.random() * (DEFAULT_DELTA_PER_POSITION_MS * 0.25);
            durationsByRow[row] = DEFAULT_BASE_DURATION_MS + pos * DEFAULT_DELTA_PER_POSITION_MS + jitter;
        }
        state.durationsMsByRow = durationsByRow;

        // Disable button during race
        const btn = (raceContainer as any).startRaceButton as Container | undefined;
        if (btn && (btn as any).setDisabled) {
            (btn as any).setDisabled(true);
        }

        // switch textures to running animated sprite
        const durations = state.durationsMsByRow;
        const minDuration = Math.min.apply(null, durations);
        const maxDuration = Math.max.apply(null, durations);
        for (let row = 0; row < totalTracks; row++) {
            const tortoiseContainer = (raceContainer as any).tortoises[row] as Container;
            const tortoiseButton = tortoiseContainer.children[0] as any;
            const d = durations[row];
            const norm = maxDuration === minDuration ? 0.5 : (maxDuration - d) / (maxDuration - minDuration); // 0=slowest, 1=fastest
            const animSpeed = ANIM_SPEED_MIN + norm * (ANIM_SPEED_MAX - ANIM_SPEED_MIN);
            const anim = createSpriteFromLoadedAssets('runningTortoise', {
                autoplay: true,
                loop: true,
                animationSpeed: animSpeed,
                anchor: 0.5,
            });
            if (tortoiseButton && tortoiseButton.setTexture) {
                tortoiseButton.setTexture(anim);
            }
            state.animByRow[row] = anim;
            state.finishedByRow[row] = false;
        }

        state.isRacing = true;
        state.startTimestamp = null;
        state.rafId = requestAnimationFrame(tick);
    };

    // Attach API to the race container for external use
    (raceContainer as any).startRace = startRace;
    (raceContainer as any).stopRace = stopRace;
    (raceContainer as any).recomputeRaceTargets = recomputeTargets;

    return { startRace, stopRace, recomputeTargets };
}


