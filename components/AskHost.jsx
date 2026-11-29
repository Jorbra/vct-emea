"use client";

import { useEffect, useRef, useState } from "react";
import { setAskHost } from "../lib/ask.js";
import { useT } from "./lang.jsx";

/** The window of the site's confirmation questions (lib/ask.js): Cancel (focused, also Escape or a click outside) or Confirm. */
export default function AskHost() {
  const tr = useT();
  const [ask, setAsk] = useState(null);
  const cancelBtn = useRef(null);

  useEffect(() => {
    setAskHost(({ text, danger }) => new Promise((resolve) => {
      setAsk((prev) => {
        if (prev) prev.resolve(false); // a new question replaces one left open
        return { text, danger, resolve };
      });
    }));
    return () => setAskHost(null);
  }, []);

  const close = (answer) => {
    setAsk((cur) => {
      if (cur) cur.resolve(answer);
      return null;
    });
  };

  useEffect(() => {
    if (!ask) return undefined;
    cancelBtn.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(false); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [ask]);

  if (!ask) return null;
  return (
    <div className="unsavedask" role="presentation" onClick={() => close(false)}>
      <div className="unsavedbox" role="alertdialog" aria-modal="true" aria-labelledby="ask-q" onClick={(e) => e.stopPropagation()}>
        <p id="ask-q">{ask.text}</p>
        <div className="row">
          <button type="button" className="btn" ref={cancelBtn} onClick={() => close(false)}>{tr("Cancel")}</button>
          <button type="button" className={"btn " + (ask.danger ? "danger" : "pri")} onClick={() => close(true)}>{tr("Confirm")}</button>
        </div>
      </div>
    </div>
  );
}
