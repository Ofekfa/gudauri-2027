import { describe, expect, it } from 'vitest';
import type { IpcamliveWebcam, LinkWebcam, YoutubeWebcam } from '../../data/zones';
import {
  YOUTUBE_EMBED_ORIGIN,
  ipcamliveEmbedUrl,
  playerErrorCode,
  selectWebcam,
  webcamEmbedUrl,
  webcamThumbnailUrl,
  webcamWatchUrl,
} from './webcam';

const cam: YoutubeWebcam = {
  provider: 'youtube',
  id: '7uoyrER_QB4',
  label: 'Kudebi',
  checkedOn: '2026-11-15',
};
const ORIGIN = 'https://ofekfa.github.io';

const linkCam: LinkWebcam = {
  provider: 'link',
  id: 'hotel-cam',
  label: 'Hotel',
  url: 'https://example.com/webcam/',
  siteName: 'example.com',
  note: 'Next to the lift',
  checkedOn: '2026-12-31',
};

describe('selectWebcam', () => {
  it('defaults to the first camera', () => {
    expect(selectWebcam([cam, linkCam], null)).toBe(cam);
    expect(selectWebcam([linkCam, cam], null)).toBe(linkCam);
  });

  it('returns the chosen camera', () => {
    expect(selectWebcam([cam, linkCam], linkCam.id)).toBe(linkCam);
  });

  it('falls back to the default for an id from another zone', () => {
    expect(selectWebcam([cam], linkCam.id)).toBe(cam);
  });
});

describe('webcamEmbedUrl', () => {
  const url = new URL(webcamEmbedUrl(cam, ORIGIN));

  it('uses the privacy-enhanced embed for the video id', () => {
    expect(url.origin).toBe('https://www.youtube-nocookie.com');
    expect(url.pathname).toBe('/embed/7uoyrER_QB4');
  });

  it('is always muted and plays inline', () => {
    expect(url.searchParams.get('mute')).toBe('1');
    expect(url.searchParams.get('autoplay')).toBe('1');
    expect(url.searchParams.get('playsinline')).toBe('1');
  });

  it('enables the IFrame API for our origin so errors can be detected', () => {
    expect(url.searchParams.get('enablejsapi')).toBe('1');
    expect(url.searchParams.get('origin')).toBe(ORIGIN);
  });
});

describe('ipcamliveEmbedUrl', () => {
  const ipCam: IpcamliveWebcam = { ...linkCam, provider: 'ipcamlive', alias: '5df6407e5ca46' };
  const url = new URL(ipcamliveEmbedUrl(ipCam));

  it('uses the official player for the camera alias', () => {
    expect(url.origin + url.pathname).toBe('https://g2.ipcamlive.com/player/player.php');
    expect(url.searchParams.get('alias')).toBe('5df6407e5ca46');
  });

  it('is always muted', () => {
    expect(url.searchParams.get('mute')).toBe('1');
    expect(url.searchParams.get('autoplay')).toBe('1');
  });
});

describe('webcam links', () => {
  it('builds the watch and thumbnail URLs', () => {
    expect(webcamWatchUrl(cam)).toBe('https://www.youtube.com/watch?v=7uoyrER_QB4');
    expect(webcamThumbnailUrl(cam)).toBe('https://i.ytimg.com/vi/7uoyrER_QB4/hqdefault.jpg');
  });
});

describe('playerErrorCode', () => {
  const msg = (o: unknown) => JSON.stringify(o);

  it('reads the error code from a player onError message', () => {
    expect(playerErrorCode(YOUTUBE_EMBED_ORIGIN, msg({ event: 'onError', info: 150 }))).toBe(150);
    expect(playerErrorCode(YOUTUBE_EMBED_ORIGIN, msg({ event: 'onError', info: '100' }))).toBe(100);
  });

  it('ignores other events, origins and junk', () => {
    expect(playerErrorCode(YOUTUBE_EMBED_ORIGIN, msg({ event: 'onReady' }))).toBeNull();
    expect(
      playerErrorCode('https://evil.example', msg({ event: 'onError', info: 150 })),
    ).toBeNull();
    expect(playerErrorCode(YOUTUBE_EMBED_ORIGIN, 'not json')).toBeNull();
    expect(playerErrorCode(YOUTUBE_EMBED_ORIGIN, { event: 'onError' })).toBeNull();
    expect(playerErrorCode(YOUTUBE_EMBED_ORIGIN, 'null')).toBeNull();
  });
});
