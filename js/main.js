/* Resume Rebuilder: start-up */
S.startApp = 'word';
document.querySelectorAll('input[name=app]').forEach(r => r.onchange = () => { S.startApp = r.value; });
function modeUI() { $('#copyLink').classList.toggle('hide', !(modeKnown && (isPublic() || PUBLIC_URL))); $('#dlGoogle').classList.toggle('hide', !(sample && mcp)); }
if (CL) {
  CL.use('sample').then(x => { sample = x; modeKnown = true; setMode(); modeUI(); }).catch(() => { modeKnown = true; setMode(); modeUI(); });
  CL.use('mcp').then(x => { mcp = x; modeUI(); }).catch(() => { });
  CL.use('downloads').then(x => { downloads = x; }).catch(() => { });
}
fetch('protos.json').then(r => r.json()).then(j => kits = j).catch(() => { });
setTimeout(() => { setMode(); modeUI(); }, 0);
window.addEventListener('hashchange', () => { if (isPublic()) openFromHash(); });
