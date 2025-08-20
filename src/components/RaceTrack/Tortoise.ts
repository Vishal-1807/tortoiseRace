import { Container, Sprite, Assets } from 'pixi.js';
import { UI_POS } from '../constants/Positions';
import { UI_THEME } from '../constants/UIThemeColors';
import { createButton } from '../commons';

export const createTortoise = (appWidth: number, appHeight: number, rowNumber: number, raceTracks: any[]) => {
  const container = new Container();
  container.zIndex = 100;

  // Get the actual race track button position from inside the container
  const raceTrackButton = raceTracks[rowNumber].children[0]; // The button is the first child of the container

  const tortoise = createButton({
    x: appWidth * UI_POS.RACE_TRACK_X_RATIO - (appWidth * UI_POS.RACE_TRACK_WIDTH_RATIO/2) - (appWidth * UI_POS.TORTOISE_WIDTH_RATIO/2),
    y: raceTrackButton.y,
    anchor: { x: 0.5, y: 0.5 },
    width: appWidth * UI_POS.TORTOISE_WIDTH_RATIO,
    height: appHeight * UI_POS.TORTOISE_HEIGHT_RATIO,
    texture: Assets.get('tortoise'),
    shadow: false,
    hoverTint: UI_THEME.TORTOISE[rowNumber],
    tint: UI_THEME.TORTOISE[rowNumber],
  });

  const resize = (newWidth: number, newHeight: number, raceTracks: any[], rowNumber: number) => {
    // Get the updated race track button position
    const raceTrackButton = raceTracks[rowNumber].children[0];
    (tortoise as any).setPosition(newWidth * UI_POS.RACE_TRACK_X_RATIO - (newWidth * UI_POS.RACE_TRACK_WIDTH_RATIO/2) - (newWidth * UI_POS.TORTOISE_WIDTH_RATIO/2), raceTrackButton.y);
    (tortoise as any).setSize(newWidth * UI_POS.TORTOISE_WIDTH_RATIO, newHeight * UI_POS.TORTOISE_HEIGHT_RATIO);
  };

  // Attach the resize function to the container, not the tortoise button
  (container as any).resize = resize;
  
  container.addChild(tortoise);

  return container;
};

export default createTortoise;
    