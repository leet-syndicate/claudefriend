import { useEffect, useRef, useState } from "react";
import { CitySearch } from "./map/CitySearch";
import { pickCity } from "./map/pick";
import worldUrl from "./map/world.json?url";
import { WorldMap } from "./map/WorldMap";
import type { Picked, WorldData } from "./map/types";

interface MapDialogProps {
  onPick: (picked: Picked) => void;
  onClose: () => void;
}

export default function MapDialog({ onPick, onClose }: MapDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<WorldData>();

  useEffect(() => {
    dialog.current?.showModal();
    fetch(worldUrl)
      .then((reply) => reply.json() as Promise<WorldData>)
      .then(setData)
      .catch((e: unknown) => console.error("map data", e));
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      // Escape closes this map only, not the settings window behind it.
      onKeyDown={(e) => e.key === "Escape" && e.stopPropagation()}
      className="m-auto w-[min(880px,92vw)] rounded-2xl border border-white/10 bg-black p-4 text-white select-none backdrop:bg-black/80"
    >
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm">
          Click where you are{" "}
          <span className="text-xs text-white/45">· scroll to zoom, drag to move</span>
        </p>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="rounded-lg bg-white/10 px-3 py-1.5 text-xs outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/40"
        >
          Cancel
        </button>
      </div>
      {data ? (
        <>
          <CitySearch cities={data.cities} onPick={(city) => onPick(pickCity(city))} />
          <WorldMap data={data} onPick={onPick} />
          <p className="mt-2 text-[10px] text-white/35">
            City data by GeoNames.org (CC BY 4.0) · map by Natural Earth
          </p>
        </>
      ) : (
        <p className="aspect-[12/5] text-xs text-white/45">Loading map…</p>
      )}
    </dialog>
  );
}
