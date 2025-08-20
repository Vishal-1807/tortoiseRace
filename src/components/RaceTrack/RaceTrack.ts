import { Container, Graphics, Sprite, Texture, Assets } from 'pixi.js';
import { createButton } from '../commons/Button';
import { tempSlotIconsNames } from '../constants/GameConstants';

export const createRaceTrack = ({
    gameContainerWidth,
    gameContainerHeight,
    xRatio,
    yRatio,
    widthRatio,
    heightRatio,
    rowNumber,
  }: {
    gameContainerWidth: number;
    gameContainerHeight: number;
    xRatio: number;
    yRatio: number;
    widthRatio: number;
    heightRatio: number;
    rowNumber: number,
  }) => {
    const container = new Container();
    container.zIndex = 100;
  
    const raceTrack = createButton({
      x: gameContainerWidth * xRatio,
      y: gameContainerHeight * yRatio,
      anchor: { x: 0.5, y: 0.5 },
      width: gameContainerWidth * widthRatio,
      height: gameContainerHeight * heightRatio,
      texture: Assets.get('raceTrack'),
      shadow: false,
    });
  
    const resize = (newWidth: number, newHeight: number) => {
      (raceTrack as any).setPosition(newWidth * xRatio, newHeight * yRatio);
      (raceTrack as any).setSize(newWidth * widthRatio, newHeight * heightRatio);
      console.log(`RaceTrack resized to: ${newWidth}x${newHeight} and ratios x:${xRatio}, y:${yRatio}, w:${widthRatio}, h:${heightRatio}`);
    };
  
    container.addChild(raceTrack);
    (container as any).resize = resize;
  
    return container;
  };
  
  export default createRaceTrack;