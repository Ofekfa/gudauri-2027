import { describe, expect, it } from 'vitest';
import { IPCAMLIVE_ALIAS_PATTERN, YOUTUBE_ID_PATTERN } from '../lib/weather/webcam';
import { ZONES } from './zones';

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

describe('zones', () => {
  it('has unique ids and the three zones', () => {
    expect(ZONES.map((z) => z.id).sort()).toEqual(['base', 'mid', 'top']);
  });

  it('gives every zone at least one webcam', () => {
    for (const zone of ZONES) expect(zone.webcams.length).toBeGreaterThan(0);
  });

  it('has valid webcam data for every provider', () => {
    for (const cam of ZONES.flatMap((z) => z.webcams)) {
      expect(cam.label.trim()).not.toBe('');
      expect(cam.checkedOn).toMatch(ISO_DAY);
      expect(Number.isNaN(Date.parse(cam.checkedOn))).toBe(false);
      switch (cam.provider) {
        case 'youtube':
          expect(cam.id).toMatch(YOUTUBE_ID_PATTERN);
          break;
        case 'ipcamlive':
        case 'link': {
          if (cam.provider === 'ipcamlive') expect(cam.alias).toMatch(IPCAMLIVE_ALIAS_PATTERN);
          const url = new URL(cam.url);
          expect(url.protocol).toBe('https:');
          expect(url.hostname.replace(/^www\./, '')).toBe(cam.siteName);
          expect(cam.note.trim()).not.toBe('');
          break;
        }
      }
    }
  });

  it('uses unique webcam ids across all zones', () => {
    const ids = ZONES.flatMap((z) => z.webcams.map((cam) => cam.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps each zone’s default camera', () => {
    expect(ZONES.map((z) => [z.id, z.webcams[0].provider, z.webcams[0].label])).toEqual([
      ['base', 'ipcamlive', 'Hotel Carpe Diem'],
      ['mid', 'youtube', 'Soliko (Vitamin Cafe)'],
      ['top', 'youtube', 'Kudebi (Vitamin Cafe)'],
    ]);
  });
});
