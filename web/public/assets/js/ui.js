// Common controls, messages and theme preference.

const el = id => document.getElementById(id);

const escapeText = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');

const root=el('content');
const banner=el('message');
function say(key) {
  banner.classList.toggle('good',key==='saved');
  banner.textContent=key ? t(key) : '';
}
function applyAppearance() {
  const dark=previewStore.getItem('yarnos.theme')==='night';
  document.body.classList.toggle('night',dark);
  el('appearance').textContent=t(dark?'light':'dark');
}
el('appearance').onclick=()=>{
  previewStore.setItem('yarnos.theme',document.body.classList.contains('night')?'day':'night');
  applyAppearance();
};

function button(key,target='') {
  return `<button type="button" data-action="${key}" data-target="${escapeText(target)}">${t(key)}</button>`;
}
function field(key,name=key,type='text',extra='') {
  return `<label>${t(key)}<input required name="${name}" type="${type}" ${extra}></label>`;
}

function line(title,summary,control='') {
  return `<div class="item"><div><b>${escapeText(title)}</b><p>${escapeText(summary)}</p></div>${control}</div>`;
}
