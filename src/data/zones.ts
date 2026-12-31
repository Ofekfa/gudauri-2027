/**
 * Weather zones on the mountain. Elevations were checked with the Open-Meteo
 * Elevation API against OpenStreetMap lift stations (October 2026).
 */
export type ZoneId = 'base' | 'mid' | 'top';

interface WebcamBase {
  /** Unique across all zones. */
  id: string;
  label: string;
  /** Last time we confirmed the camera works the way it's shown here. */
  checkedOn: string;
}

export interface YoutubeWebcam extends WebcamBase {
  provider: 'youtube';
  /** YouTube video/stream id. Live streams get new ids after restarts, so re-check now and then. */
  id: string;
}

/** A camera we may not embed: the card links to a page that shows it. */
export interface LinkWebcam extends WebcamBase {
  provider: 'link';
  url: string;
  /** The site the link opens, e.g. "gudauri.info". */
  siteName: string;
  /** Where the camera is, relative to the zone. */
  note: string;
}

/** An ipcamlive.com camera in its own player; `url` is the credited page and the fallback link. */
export interface IpcamliveWebcam extends Omit<LinkWebcam, 'provider'> {
  provider: 'ipcamlive';
  /** The camera's public alias in the player URL. */
  alias: string;
}

export type Webcam = YoutubeWebcam | IpcamliveWebcam | LinkWebcam;

/** At least one camera; the first is the default. */
export type WebcamList = readonly [Webcam, ...Webcam[]];

export interface Zone {
  id: ZoneId;
  name: string;
  /** Where this is, in skier terms. */
  place: string;
  lat: number;
  lon: number;
  elevationM: number;
  webcams: WebcamList;
}

export const ZONES: Zone[] = [
  {
    id: 'base',
    name: 'Village',
    place: 'Marco Polo Hotel and the Pirveli lift',
    lat: 42.4613,
    lon: 44.4842,
    elevationM: 2000,
    webcams: [
      {
        // Embedding awaits the hotel's permission. If they decline: provider 'link', no alias.
        provider: 'ipcamlive',
        id: 'carpe-diem',
        alias: '5df6407e5ca46',
        label: 'Hotel Carpe Diem',
        url: 'https://www.gudauri.info/webcam/',
        siteName: 'gudauri.info',
        note: 'About 1 km up the road from our hotel, 140 m higher',
        checkedOn: '2026-12-31',
      },
    ],
  },
  {
    id: 'mid',
    name: 'Mid-mountain',
    place: 'Top of the Goodaura gondola (Shino and Soliko lifts arrive here)',
    lat: 42.4924,
    lon: 44.4943,
    elevationM: 2700,
    webcams: [
      {
        provider: 'youtube',
        id: 'vBVWcSjPAZM',
        label: 'Soliko (Vitamin Cafe)',
        checkedOn: '2026-10-22',
      },
    ],
  },
  {
    id: 'top',
    name: 'Top',
    place: 'Top of the Kudebi chairlift',
    lat: 42.497,
    lon: 44.5075,
    elevationM: 2950,
    webcams: [
      {
        provider: 'youtube',
        id: '7uoyrER_QB4',
        label: 'Kudebi (Vitamin Cafe)',
        checkedOn: '2026-11-15',
      },
    ],
  },
];
