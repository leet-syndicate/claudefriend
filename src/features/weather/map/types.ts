/** [name, longitude, latitude, country code], listed from most to fewest people. */
export type City = readonly [
  string,
  number,
  number,
  string,
  /** Other spellings, "|" separated; only for large cities. */
  string?,
];

export interface WorldData {
  readonly paths: readonly string[];
  readonly cities: readonly City[];
}

/** Width / height of the map: the whole world without the empty Antarctic strip. */
export const ASPECT = 2.4;

/** The visible part of the map in SVG units: x = lon + 180, y = 90 - lat; height = width / ASPECT. */
export interface View {
  readonly x: number;
  readonly y: number;
  readonly w: number;
}

export interface Picked {
  readonly lat: number;
  readonly lon: number;
  readonly place: string;
}
