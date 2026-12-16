const T = {
  ar: {
    title: 'قصّ',
    pick: 'اختار فيديو من جهازك',
    pickHint: 'MP4 أو WebM أو MOV · الملف بيفضل على جهازك',
    start: 'البداية', end: 'النهاية', length: 'المدة',
    setStart: 'البداية = الوقت الحالي',
    setEnd: 'النهاية = الوقت الحالي',
    preview: 'معاينة المقطع',
    export: 'قص وتحميل',
    download: 'تحميل المقطع',
    loading: 'جاري تحميل محرك المونتاج (أول مرة بس)…',
    working: 'جاري القص…',
    done: 'خلص! المقطع جاهز للتحميل.',
    fail: 'حصلت مشكلة أثناء القص. جرّب فيديو تاني أو متصفح تاني.',
    tooShort: 'المقطع لازم يكون نص ثانية على الأقل',
    bigFile: 'الملف كبير، والموبايل ممكن يبطأ أو يقفل.',
    unknownDur: 'مقدرناش نقرأ الفيديو ده. جرّب ملف تاني.',
    note: 'كل حاجة بتتعالج على جهازك ومفيش أي رفع لسيرفر. القص بيحافظ على الجودة الأصلية، وممكن تتغير البداية بجزء من الثانية حسب أقرب إطار رئيسي.',
    langBtn: 'English'
  },
  en: {
    title: 'Clip',
    pick: 'Choose a video from your device',
    pickHint: 'MP4, WebM or MOV · the file stays on your device',
    start: 'Start', end: 'End', length: 'Length',
    setStart: 'Set start to current time',
    setEnd: 'Set end to current time',
    preview: 'Preview clip',
    export: 'Trim & download',
    download: 'Download clip',
    loading: 'Loading editing engine (first time only)…',
    working: 'Trimming…',
    done: 'Done! Your clip is ready.',
    fail: 'Something went wrong while trimming. Try another video or browser.',
    tooShort: 'The clip must be at least half a second long',
    bigFile: 'This file is large; on phones it may be slow or crash.',
    unknownDur: 'Could not read this video. Try a different file.',
    note: 'Everything runs on your device; nothing is uploaded. Trimming keeps the original quality and cuts at the nearest keyframe, so the start may shift by a fraction of a second.',
    langBtn: 'العربية'
  }
};

let lang = 'ar';
const t = k => T[lang][k];

function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = lang === 'ar' ? 'قصّ · Clip' : 'Clip · قصّ';
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.getElementById('langBtn').textContent = t('langBtn');
  document.getElementById('dl').textContent = t('download');
}

document.getElementById('langBtn').addEventListener('click', () => {
  lang = lang === 'ar' ? 'en' : 'ar';
  applyLang();
});

const fileInput = document.getElementById('file');
const editor = document.getElementById('editor');
const video = document.getElementById('video');
const startR = document.getElementById('startR');
const endR = document.getElementById('endR');
const sel = document.getElementById('sel');
const startT = document.getElementById('startT');
const endT = document.getElementById('endT');
const lenT = document.getElementById('lenT');
const exportBtn = document.getElementById('exportBtn');
const progWrap = document.getElementById('progWrap');
const prog = document.getElementById('prog');
const statusEl = document.getElementById('status');
const result = document.getElementById('result');
const outVideo = document.getElementById('outVideo');
const dl = document.getElementById('dl');
const MIN_LEN = 0.5;
const WARN_SIZE = 200 * 1024 * 1024;

let fileObj = null, objUrl = null, dur = 0, previewing = false;
let ff = null, ffReady = false, outUrl = null;

function fmt(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec - Math.floor(sec)) * 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function setStatus(msg, isError = false) {
  statusEl.textContent = msg || '';
  statusEl.classList.toggle('error', !!isError);
}

function getRange() {
  return { s: +startR.value, e: +endR.value };
}

function updateUI() {
  const { s, e } = getRange();
  if (dur > 0) {
    sel.style.left = (s / dur * 100) + '%';
    sel.style.width = ((e - s) / dur * 100) + '%';
  }
  startT.textContent = fmt(s);
  endT.textContent = fmt(e);
  lenT.textContent = fmt(e - s);
  exportBtn.disabled = (e - s) < MIN_LEN;
}

fileInput.addEventListener('change', e => {
  const f = e.target.files[0];
  if (!f) return;
  fileObj = f;
  if (objUrl) URL.revokeObjectURL(objUrl);
  objUrl = URL.createObjectURL(f);
  video.src = objUrl;
  editor.hidden = false;
  result.hidden = true;
  setStatus(f.size > WARN_SIZE ? t('bigFile') : '', false);
});

video.addEventListener('loadedmetadata', () => {
  dur = video.duration;
  if (!isFinite(dur) || dur <= 0) {
    setStatus(t('unknownDur'), true);
    return;
  }
  startR.max = endR.max = dur;
  startR.value = 0;
  endR.value = dur;
  updateUI();
});

startR.addEventListener('input', () => {
  const { e } = getRange();
  if (+startR.value > e - MIN_LEN) startR.value = (e - MIN_LEN).toFixed(2);
  updateUI();
});

endR.addEventListener('input', () => {
  const { s } = getRange();
  if (+endR.value < s + MIN_LEN) endR.value = (s + MIN_LEN).toFixed(2);
  updateUI();
});

document.getElementById('setStart').addEventListener('click', () => {
  const { e } = getRange();
  startR.value = Math.min(video.currentTime, e - MIN_LEN).toFixed(2);
  updateUI();
});

document.getElementById('setEnd').addEventListener('click', () => {
  const { s } = getRange();
  endR.value = Math.max(video.currentTime, s + MIN_LEN).toFixed(2);
  updateUI();
});

document.getElementById('preview').addEventListener('click', () => {
  const { s } = getRange();
  previewing = true;
  video.currentTime = s;
  video.play();
});

video.addEventListener('timeupdate', () => {
  if (previewing && video.currentTime >= getRange().e) {
    video.pause();
    previewing = false;
  }
});
video.addEventListener('pause', () => { previewing = false; });

async function loadFF() {
  if (ffReady) return;
  if (!ff) {
    ff = new FFmpegWASM.FFmpeg();
    ff.on('progress', ({ progress }) => {
      prog.style.width = Math.max(0, Math.min(100, progress * 100)) + '%';
    });
  }
  const base = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd';
  await ff.load({
    coreURL: await FFmpegUtil.toBlobURL(`${base}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await FFmpegUtil.toBlobURL(`${base}/ffmpeg-core.wasm`, 'application/wasm')
  });
  ffReady = true;
}

exportBtn.addEventListener('click', async () => {
  const { s, e } = getRange();
  const len = e - s;
  if (len < MIN_LEN) {
    setStatus(t('tooShort'), true);
    return;
  }

  exportBtn.disabled = true;
  progWrap.hidden = false;
  prog.style.width = '0%';
  result.hidden = true;

  const ext = ((fileObj.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '')) || 'mp4';
  const inName = 'input.' + ext;
  const outName = 'output.' + ext;

  try {
    setStatus(t('loading'));
    await loadFF();

    setStatus(t('working'));
    await ff.writeFile(inName, await FFmpegUtil.fetchFile(fileObj));
    await ff.exec([
      '-ss', s.toFixed(3),
      '-i', inName,
      '-t', len.toFixed(3),
      '-c', 'copy',
      '-avoid_negative_ts', 'make_zero',
      outName
    ]);

    const data = await ff.readFile(outName);
    if (outUrl) URL.revokeObjectURL(outUrl);
    const mime = fileObj.type || ('video/' + ext);
    outUrl = URL.createObjectURL(new Blob([data], { type: mime }));

    outVideo.src = outUrl;
    dl.href = outUrl;
    dl.download = 'clip.' + ext;
    result.hidden = false;
    setStatus(t('done'));

    await ff.deleteFile(inName);
    await ff.deleteFile(outName);
  } catch (err) {
    console.error(err);
    setStatus(t('fail'), true);
  } finally {
    exportBtn.disabled = false;
    progWrap.hidden = true;
  }
});

applyLang();