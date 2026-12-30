interface WeatherConsentProps {
  onAgree: () => void;
  onDecline: () => void;
}

const BUTTON =
  "rounded-lg px-3 py-1.5 text-xs text-white outline-none focus-visible:ring-2 focus-visible:ring-white/40";

/** Nothing is sent to Open-Meteo until the user agrees here. */
export function WeatherConsent({ onAgree, onDecline }: WeatherConsentProps) {
  return (
    <div className="py-4 text-xs text-white/60">
      <p>
        To show the weather, ClaudeFriend sends the spot you pick on the map, rounded to
        about 10 km, to Open-Meteo.com about every 15 minutes. Like any web service,
        Open-Meteo also sees your IP address. No account or token is used. The free
        service is for non-commercial use.
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onAgree} className={`${BUTTON} bg-claude`}>
          I agree
        </button>
        <button type="button" onClick={onDecline} className={`${BUTTON} bg-white/10`}>
          No thanks
        </button>
      </div>
    </div>
  );
}
