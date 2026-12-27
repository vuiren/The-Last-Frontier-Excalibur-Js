import { Color, DisplayMode, Engine, FadeInOut } from "excalibur";
import { loader } from "./resources";
import { FightLevel1 } from "./tacticalFight/fightLevel1";
import { HubLevel } from "./tacticalFight/hubLevel";
import { StrategicMap } from "./strategicMap/strategicMap";
import { FlatFightLevel } from "./tacticalFight/flatFightLevel";

// Goal is to keep main.ts small and just enough to configure the engine

const game = new Engine({
  width: 800, // Logical width and height in game pixels
  height: 600,
  maxFps: 120,
  displayMode: DisplayMode.FitScreenAndFill, // Display mode tells excalibur how to fill the window
  snapToPixel: true,
  pixelArt: true, // pixelArt will turn on the correct settings to render pixel art without jaggies or shimmering artifacts
  scenes: {
    start: HubLevel,
    fight: FightLevel1,
    strategicMap: StrategicMap,
    flatFightLevel: FlatFightLevel,
  },
  physics: {
    enabled: false,
  }
});

await game.start('strategicMap', { // name of the start scene 'start'
  loader, // Optional loader (but needed for loading images/sounds)
  inTransition: new FadeInOut({ // Optional in transitrion
    duration: 1000,
    direction: 'in',
    color: Color.fromHex("1F4073")
  })
})