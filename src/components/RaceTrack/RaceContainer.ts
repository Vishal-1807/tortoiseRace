import { Container, Graphics, Sprite, Texture, Assets } from 'pixi.js';
import { UI_POS } from '../constants/Positions';
import { TOTAL_TRACKS } from '../constants/GameConstants';
import { createRaceTrack, createTortoise }  from '../../components';
import { createButton } from '../commons';
import { attachRaceMovement } from '../Logic/RaceMovement';

export const createRaceContainer = (appWidth: number, appHeight: number) => {
    const raceContainer = new Container();
    raceContainer.zIndex = 100;
    raceContainer.sortableChildren = true;
    
    // Center the race container vertically in the gameBoard
    raceContainer.x = 0;
    raceContainer.y = 0;

    const total_tracks = TOTAL_TRACKS;

    const RACE_TRACK_HEIGHT_RATIO = (1 - (UI_POS.RACE_CONTAINER_EDGES_SPACING_RATIO * 2)) / total_tracks;

    const RACE_TRACK_Y_RATIO = UI_POS.RACE_CONTAINER_EDGES_SPACING_RATIO + (RACE_TRACK_HEIGHT_RATIO / 2) + ((total_tracks-3) * Math.abs(UI_POS.RACE_TRACK_OFFSET_RATIO));

    let raceTracks: any[] = [];

    // ---------- tracks ----------- //
    for(let i = 0; i < total_tracks; i++) {
        const raceTrack = createRaceTrack({
            gameContainerWidth: appWidth,
            gameContainerHeight: appHeight,
            xRatio: UI_POS.RACE_TRACK_X_RATIO,
            yRatio: i > 0 ? RACE_TRACK_Y_RATIO + (RACE_TRACK_HEIGHT_RATIO * i) + (UI_POS.RACE_TRACK_OFFSET_RATIO * i): RACE_TRACK_Y_RATIO,
            widthRatio: UI_POS.RACE_TRACK_WIDTH_RATIO,
            heightRatio: RACE_TRACK_HEIGHT_RATIO,
            rowNumber: i,
        })
        raceTracks.push(raceTrack);
    }

    raceTracks.forEach((raceTrack: any) => {
        raceContainer.addChild(raceTrack);
    });

    // ----------- win flag ----------- //
    const winFlag = createButton({
        x: appWidth/2 + raceTracks[0].width/2 + appWidth * UI_POS.WIN_FLAG_WIDTH_RATIO/2,
        y: appHeight/2,
        anchor: { x: 0.5, y: 0.5 },
        width: appWidth * UI_POS.WIN_FLAG_WIDTH_RATIO,
        height: ((appHeight * RACE_TRACK_HEIGHT_RATIO) * total_tracks) + (appHeight * UI_POS.RACE_TRACK_OFFSET_RATIO * (total_tracks-2)),
        texture: Assets.get('winFlag'),
        shadow: false,
        hoverTint: 'none'
    });
    
    raceContainer.addChild(winFlag);

    // ----------- tortoises ----------- //
    const tortoises: any[] = [];
    for(let i = 0; i < total_tracks; i++) {
        const tortoise = createTortoise(appWidth, appHeight, i, raceTracks);
        tortoises.push(tortoise);
    }
    tortoises.forEach((tortoise: any) => {
        raceContainer.addChild(tortoise);
    });

    // Expose references for logic layer
    (raceContainer as any).raceTracks = raceTracks;
    (raceContainer as any).tortoises = tortoises;

    // ----------- start race button ----------- //
    const startBtnWidth = appWidth * 0.2;
    const startBtnHeight = appHeight * 0.08;
    const startBtnX = appWidth * 0.5;
    const startBtnY = appHeight * 1;

    const startRaceButton = createButton({
        x: startBtnX,
        y: startBtnY,
        width: startBtnWidth,
        height: startBtnHeight,
        label: 'Start Race',
        textColor: '#000000',
        color: '#ffffff',
        hoverTint: '#dddddd',
        onClick: () => {
            if ((raceContainer as any).startRace) {
                (raceContainer as any).startRace();
            }
        }
    });
    (raceContainer as any).startRaceButton = startRaceButton;
    raceContainer.addChild(startRaceButton);

    // Attach movement logic
    const movement = attachRaceMovement(raceContainer, appWidth, appHeight);

    const resize = (newWidth: number, newHeight: number) => {
        // ----- race track ----- //
        raceTracks.forEach((raceTrack) => {
            raceTrack.resize(newWidth, newHeight);
        });

        // ----- win flag ----- //
        (winFlag as any).setPosition(newWidth/2 + raceTracks[0].width/2 + newWidth * UI_POS.WIN_FLAG_WIDTH_RATIO/2, newHeight/2);
        (winFlag as any).setSize(newWidth * UI_POS.WIN_FLAG_WIDTH_RATIO, ((newHeight * RACE_TRACK_HEIGHT_RATIO) * total_tracks) + (newHeight * UI_POS.RACE_TRACK_OFFSET_RATIO * (total_tracks-2)));

        // ----- tortoises ----- //
        tortoises.forEach((tortoise: any, index: number) => {
            tortoise.resize(newWidth, newHeight, raceTracks, index);
            // reset offset used for movement to maintain layout after resize
            tortoise.x = 0;
        });

        // ----- start button ----- //
        (startRaceButton as any).setPosition(newWidth * 0.5, newHeight * 0.92);
        (startRaceButton as any).setSize(newWidth * 0.2, newHeight * 0.08);

        // Recompute race end targets for new size
        if ((raceContainer as any).recomputeRaceTargets) {
            (raceContainer as any).recomputeRaceTargets(newWidth, newHeight);
        }
    };

    (raceContainer as any).resize = resize;

    return raceContainer;
}

export default createRaceContainer;