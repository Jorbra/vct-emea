// While the editor is being made on the server (its data is large: most of a second, more on a busy server), the page
// arrives at once with this screen, and the opening animation plays over it, instead of a blank tab.
export default function Loading() {
  return (
    <div className="edload" role="status" aria-live="polite">
      <img src="/brand/emea-icon.png" alt="" width="44" height="44" />
      <b>Mode éditeur</b>
      <span className="edload-bar" aria-hidden="true"><i /></span>
      <small>Chargement de l’éditeur…</small>
    </div>
  );
}
