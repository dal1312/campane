import { useEffect, useRef } from "react";
import type { BowlId } from "@/lib/bowls";
import { asset } from "@/lib/asset";

/** Prova: la foto vera della campana come protagonista, con colpo (schiacciamento), bagliore e vibrazione. */
export function BowlPhotoHero({ bowl, hits }: { bowl: BowlId; hits: number }) {
  const ref = useRef<HTMLImageElement>(null);
  const wrap = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || hits === 0) return;
    el.classList.remove("is-struck");
    void el.offsetWidth;
    el.classList.add("is-struck");
    const w = wrap.current;
    if (w) {
      w.classList.remove("is-ringing");
      void w.offsetWidth;
      w.classList.add("is-ringing");
    }
  }, [hits]);
  return (
    <span className="photo-hero" ref={wrap}>
      <img ref={ref} src={asset(`/bowls/${bowl}.png`)} alt="" draggable={false} />
    </span>
  );
}
