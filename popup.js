// InstaKontrol - ayarlar. Değişiklikler chrome.storage.local'e yazılır,
// açık Instagram sekmeleri storage.onChanged ile anında uygular.
const DEFAULTS = {
  enabled: true,
  volume: 1,
  muted: false,
  speed: 1,
  rememberVolume: true,
  maxBoost: 3,
  seekStep: 5,
  position: 'bottom'
};

const $ = (id) => document.getElementById(id);

chrome.storage.local.get(DEFAULTS, (s) => {
  $('enabled').checked = s.enabled;
  $('rememberVolume').checked = s.rememberVolume;
  $('maxBoost').value = String(s.maxBoost);
  $('seekStep').value = String(s.seekStep);
  $('position').value = s.position;
  $('volume').max = s.maxBoost * 100;
  $('volume').value = Math.round(s.volume * 100);
  $('volumeOut').textContent = `${Math.round(s.volume * 100)}%`;
});

$('enabled').addEventListener('change', (e) => chrome.storage.local.set({ enabled: e.target.checked }));
$('rememberVolume').addEventListener('change', (e) => chrome.storage.local.set({ rememberVolume: e.target.checked }));
$('seekStep').addEventListener('change', (e) => chrome.storage.local.set({ seekStep: +e.target.value }));
$('position').addEventListener('change', (e) => chrome.storage.local.set({ position: e.target.value }));

$('maxBoost').addEventListener('change', (e) => {
  const maxBoost = +e.target.value;
  const update = { maxBoost };
  // Mevcut ses yeni sınırın üstündeyse sınıra indir
  if (+$('volume').value > maxBoost * 100) {
    $('volume').value = maxBoost * 100;
    $('volumeOut').textContent = `${maxBoost * 100}%`;
    update.volume = maxBoost;
  }
  $('volume').max = maxBoost * 100;
  chrome.storage.local.set(update);
});

$('volume').addEventListener('input', (e) => {
  const pct = +e.target.value;
  $('volumeOut').textContent = `${pct}%`;
  chrome.storage.local.set({ volume: pct / 100, muted: pct === 0 });
});
