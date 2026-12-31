import { useState } from 'preact/hooks';
import type { WebcamList } from '../../data/zones';
import { selectWebcam } from '../../lib/weather/webcam';
import { WebcamCard } from './WebcamCard';

/** A zone's live cam, with a switcher when there are several. Only the chosen one is mounted. */
export function ZoneWebcams({ webcams, zoneName }: { webcams: WebcamList; zoneName: string }) {
  const [chosenId, setChosenId] = useState<string | null>(null);
  const cam = selectWebcam(webcams, chosenId);
  return (
    <>
      {webcams.length > 1 && (
        <div class="webcam-switcher" role="group" aria-label={`Choose a ${zoneName} live cam`}>
          {webcams.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              class="chip-button"
              aria-pressed={id === cam.id}
              onClick={() => setChosenId(id)}
            >
              {zoneName} — {label}
            </button>
          ))}
        </div>
      )}
      <WebcamCard key={cam.id} cam={cam} zoneName={zoneName} />
    </>
  );
}
