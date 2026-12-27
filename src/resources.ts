import { AsepriteResource } from "@excaliburjs/plugin-aseprite";
import { LdtkResource } from "@excaliburjs/plugin-ldtk";
import { ImageSource, Loader } from "excalibur";

export const Resources = {
  Sword: new ImageSource("./images/sword.png"),
  SoldierUnit: new AsepriteResource('./units/Soldier.json'),
  UnemployedUnit: new AsepriteResource('./units/UnemployedUnit.json'),
  SoldierZombie: new AsepriteResource('./units/SoldierZombie.json'),
  FlagMarker: new AsepriteResource('./units/FlagMarker.json'),
  PlayerBase: new AsepriteResource('./buildings/Casarm 2.json'),
  Bridge: new AsepriteResource('./buildings/Bridge.json'),
  Barricade: new AsepriteResource('./buildings/NewBarricade.json'),
  DeadSoldier: new AsepriteResource('./units/DeadSoldier.json'),

  UpArrow: new ImageSource('./icons/upArrow.png'),
  DownArrow: new ImageSource('./icons/downArrow.png'),
  BuyButtonBackground: new ImageSource('./icons/BuyButtonBackground.png'),
  BuyButtonHovered: new ImageSource('./icons/BuyButtonHovered.png'),
  StartFightButton: new AsepriteResource('./icons/FightButton.json'),
  CutOrderAxe: new AsepriteResource('./icons/CutOrderAxe.json'),
  BombIcon: new AsepriteResource('./icons/DestroyIcon.json'),

  FarmHouse: new AsepriteResource('./buildings/FarmHouse.json'),
  InfectedFarmHouse: new AsepriteResource('./buildings/InfectedFarmHouse.json'),
  BuilderOutpost: new AsepriteResource('/buildings/BuilderOutpost.json'),
  Storage: new AsepriteResource('/buildings/Storage.json'),
  WoodcuttersHome: new AsepriteResource('/buildings/WoodcuttersHome.json'),
  UnemployedRestPlace: new AsepriteResource('/buildings/UnemployedRestPlace.json'),
  Tree: new AsepriteResource('/Tree.json'),

  Log: new AsepriteResource('/Log.json'),

  CaptureZoneFlag: new AsepriteResource('./buildings/CaptureZoneFlag.json'),
  OrderFlag: new AsepriteResource('./buildings/CaptureZoneFlag.json'),

  Builder: new AsepriteResource('./units/Builder.json'),
  Woodcutter: new AsepriteResource('./units/Woodcutter.json'),

  BaseLevel: new LdtkResource('./Ldtk/BaseLevel.ldtk'),
  FirstLevel: new LdtkResource('./Ldtk/FirstLevel.ldtk'),
  FlatFightLevel: new LdtkResource('./Ldtk/FlatFightLevel.ldtk'),

} as const;

export const loader = new Loader();
for (const res of Object.values(Resources)) {
  loader.addResource(res);
}
