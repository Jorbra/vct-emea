import { PageSkeleton } from "../../../../components/Round9.jsx";

// while a match page is being made on the server: the shape of a match page (banner, score, maps, table), with the preview
// "visuels" (globals.css); the plain page-shaped placeholder otherwise
export default function Loading() {
  return (
    <>
      <div className="skplain"><PageSkeleton /></div>
      <div className="wrap matchskel" aria-busy="true" aria-label="…">
        <div className="sk msk-crumb" />
        <div className="msk-head">
          <div className="msk-team"><div className="sk msk-crest" /><div className="sk msk-name" /></div>
          <div className="sk msk-score" />
          <div className="msk-team b"><div className="sk msk-crest" /><div className="sk msk-name" /></div>
        </div>
        <div className="msk-maps">{Array.from({ length: 3 }, (_, i) => <div key={i} className="sk msk-map" />)}</div>
        <div className="sk msk-tabs" />
        <div className="msk-rows">{Array.from({ length: 6 }, (_, i) => <div key={i} className="sk msk-row" />)}</div>
      </div>
    </>
  );
}
