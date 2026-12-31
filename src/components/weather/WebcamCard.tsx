import type { RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { IpcamliveWebcam, LinkWebcam, Webcam, YoutubeWebcam } from '../../data/zones';
import {
  PLAYER_LISTEN_MESSAGE,
  YOUTUBE_EMBED_ORIGIN,
  ipcamliveEmbedUrl,
  playerErrorCode,
  webcamEmbedUrl,
  webcamThumbnailUrl,
  webcamWatchUrl,
} from '../../lib/weather/webcam';
import { Icon } from '../Icon';

/** Stop the stream when less than this share of the card is visible. */
const VISIBLE_THRESHOLD = 0.1;
/** The player only answers once it's ready, so keep saying "listening" for a while. */
const LISTEN_INTERVAL_MS = 250;
const LISTEN_ATTEMPTS = 40;
/** hqdefault thumbnails are 4:3; the card crops them to 16:9. */
const THUMB_WIDTH = 480;
const THUMB_HEIGHT = 360;
/** For a deleted video YouTube serves a grey 120 × 90 placeholder instead of a 404. */
const PLACEHOLDER_THUMB_WIDTH = 120;

/** ipcamlive's player reports no errors, so a page that never loads counts as failed. */
const IPCAMLIVE_LOAD_DEADLINE_MS = 15_000;

type CamState = 'idle' | 'playing' | 'failed';

/** Stops a playing cam when its box is scrolled away or the tab hides. */
function useStopWhenUnseen(
  playing: boolean,
  boxRef: RefObject<HTMLDivElement | null>,
  setState: (state: CamState) => void,
) {
  useEffect(() => {
    if (!playing) return;
    const stop = () => setState('idle');
    const onVisibility = () => document.hidden && stop();
    document.addEventListener('visibilitychange', onVisibility);
    const observer = new IntersectionObserver(
      ([entry]) => entry && entry.intersectionRatio < VISIBLE_THRESHOLD && stop(),
      { threshold: [0, VISIBLE_THRESHOLD] },
    );
    if (boxRef.current) observer.observe(boxRef.current);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      observer.disconnect();
    };
  }, [playing, boxRef, setState]);
}

function PlayButton({ label, onPlay }: { label: string; onPlay: () => void }) {
  return (
    <button type="button" class="webcam__play" onClick={onPlay}>
      <span class="webcam__play-icon" aria-hidden="true">
        ▶
      </span>
      Play live cam
      <span class="webcam__play-sub">{label}</span>
    </button>
  );
}

/**
 * Tap-to-load YouTube live cam (privacy-enhanced domain, muted). Nothing from
 * YouTube loads until tapped, and the player is removed when scrolled away or
 * the tab hides. If the player reports an error (stream ended, embedding
 * disabled), the card falls back to a thumbnail and a link.
 */
function YoutubeCam({ cam, zoneName }: { cam: YoutubeWebcam; zoneName: string }) {
  const [state, setState] = useState<CamState>('idle');
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const listenTimer = useRef<number | undefined>(undefined);
  const playing = state === 'playing';

  useStopWhenUnseen(playing, boxRef, setState);

  useEffect(() => {
    if (!playing) return;
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frameRef.current?.contentWindow) return;
      window.clearInterval(listenTimer.current);
      if (playerErrorCode(e.origin, e.data) !== null) setState('failed');
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(listenTimer.current);
    };
  }, [playing]);

  const onFrameLoad = () => {
    let attempts = 0;
    const listen = () => {
      frameRef.current?.contentWindow?.postMessage(PLAYER_LISTEN_MESSAGE, YOUTUBE_EMBED_ORIGIN);
      attempts += 1;
      if (attempts >= LISTEN_ATTEMPTS) window.clearInterval(listenTimer.current);
    };
    window.clearInterval(listenTimer.current);
    listen();
    listenTimer.current = window.setInterval(listen, LISTEN_INTERVAL_MS);
  };

  const watchUrl = webcamWatchUrl(cam);
  return (
    <figure class="webcam">
      <div class="webcam__frame" ref={boxRef}>
        {state === 'playing' && (
          <iframe
            ref={frameRef}
            src={webcamEmbedUrl(cam, window.location.origin)}
            title={`Live webcam: ${cam.label}, ${zoneName}`}
            loading="lazy"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerpolicy="strict-origin-when-cross-origin"
            onLoad={onFrameLoad}
          />
        )}
        {state === 'idle' && <PlayButton label={cam.label} onPlay={() => setState('playing')} />}
        {state === 'failed' && (
          <div class="webcam__fallback" role="status">
            <img
              class="webcam__thumb"
              src={webcamThumbnailUrl(cam)}
              alt=""
              width={THUMB_WIDTH}
              height={THUMB_HEIGHT}
              loading="lazy"
              onLoad={(e) => {
                if (e.currentTarget.naturalWidth <= PLACEHOLDER_THUMB_WIDTH)
                  e.currentTarget.hidden = true;
              }}
              onError={(e) => (e.currentTarget.hidden = true)}
            />
            <div class="webcam__fallback-text">
              <p>This live cam can’t play here right now. The stream may have restarted.</p>
              <a href={watchUrl} target="_blank" rel="noopener noreferrer">
                Watch on YouTube ↗
              </a>
            </div>
          </div>
        )}
      </div>
      <figcaption class="webcam__caption">
        <Icon name="video" size={16} /> {zoneName} live cam · {cam.label} ·{' '}
        <a href={watchUrl} target="_blank" rel="noopener noreferrer">
          Watch on YouTube ↗
        </a>
      </figcaption>
    </figure>
  );
}

/**
 * Tap-to-load ipcamlive cam in the provider's own player (muted), removed when
 * unseen. If the player page doesn't load in time, the card becomes a link.
 */
function IpcamliveCam({ cam, zoneName }: { cam: IpcamliveWebcam; zoneName: string }) {
  const [state, setState] = useState<CamState>('idle');
  const boxRef = useRef<HTMLDivElement>(null);
  const deadline = useRef<number | undefined>(undefined);
  const playing = state === 'playing';
  useStopWhenUnseen(playing, boxRef, setState);

  useEffect(() => {
    if (!playing) return;
    deadline.current = window.setTimeout(() => setState('failed'), IPCAMLIVE_LOAD_DEADLINE_MS);
    return () => window.clearTimeout(deadline.current);
  }, [playing]);

  if (state === 'failed') return <LinkCam cam={cam} zoneName={zoneName} />;
  return (
    <figure class="webcam">
      <div class="webcam__frame" ref={boxRef}>
        {playing ? (
          <iframe
            src={ipcamliveEmbedUrl(cam)}
            title={`Live webcam: ${cam.label}, ${zoneName}`}
            allow="autoplay; fullscreen"
            referrerpolicy="strict-origin-when-cross-origin"
            onLoad={() => window.clearTimeout(deadline.current)}
          />
        ) : (
          <PlayButton label={cam.label} onPlay={() => setState('playing')} />
        )}
      </div>
      <figcaption class="webcam__caption webcam__caption--long">
        <Icon name="video" size={16} />
        <span>
          {zoneName} live cam · {cam.label}. {cam.note}.{' '}
          <a href={cam.url} target="_blank" rel="noopener noreferrer">
            Watch on {cam.siteName} ↗
          </a>
        </span>
      </figcaption>
    </figure>
  );
}

type LinkCard = Pick<LinkWebcam, 'label' | 'url' | 'siteName' | 'note'>;

/** A camera we can't show here: the same 16:9 card, opening the site that shows it. */
function LinkCam({ cam, zoneName }: { cam: LinkCard; zoneName: string }) {
  return (
    <figure class="webcam">
      <div class="webcam__frame">
        <a class="webcam__play" href={cam.url} target="_blank" rel="noopener noreferrer">
          <span class="webcam__play-icon" aria-hidden="true">
            ↗
          </span>
          Watch live on {cam.siteName}
          <span class="webcam__play-sub">{cam.label}</span>
        </a>
      </div>
      <figcaption class="webcam__caption webcam__caption--long">
        <Icon name="video" size={16} />
        <span>
          {zoneName} live cam · {cam.label}, via {cam.siteName}. {cam.note}.
        </span>
      </figcaption>
    </figure>
  );
}

export function WebcamCard({ cam, zoneName }: { cam: Webcam; zoneName: string }) {
  switch (cam.provider) {
    case 'youtube':
      return <YoutubeCam cam={cam} zoneName={zoneName} />;
    case 'ipcamlive':
      return <IpcamliveCam cam={cam} zoneName={zoneName} />;
    case 'link':
      return <LinkCam cam={cam} zoneName={zoneName} />;
  }
}
