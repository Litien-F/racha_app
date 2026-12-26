export const RACHA_FORMATS = [5, 6, 7, 10] as const;

export type RachaFormat = (typeof RACHA_FORMATS)[number];

export type Racha = {
  id: string;
  name: string;
  format: RachaFormat;
};
