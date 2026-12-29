const api = window.setupApi;
const $ = (id) => document.getElementById(id);
let info = null;
let mode = 'user';
let targetDir = '';
let installDirUsed = '';

function setStep(step) {
  document.querySelectorAll('.step').forEach((el, i) => {
    el.classList.toggle('active', i === step);
    el.classList.toggle('done', i < step);
  });
  const ids = ['panel-welcome', 'panel-options', 'panel-progress', 'panel-done'];
  document.querySelectorAll('.panel').forEach((el) => el.classList.remove('active'));
  $(ids[step]).classList.add('active');
}

function showPanel(id) {
  document.querySelectorAll('.panel').forEach((el) => el.classList.remove('active'));
  $(id).classList.add('active');
}

function status(text, activeIndex) {
  $('progressLabel').textContent = text;
  const items = [...document.querySelectorAll('.status-item')];
  items.forEach((el, i) => {
    el.classList.toggle('active', i === activeIndex);
    el.classList.toggle('done', i < activeIndex);
  });
}

async function init() {
  info = await api.info();
  targetDir = info.defaultDir;
  $('versionText').textContent = `Версия ${info.version} · Material You`;
  $('dirInput').value = targetDir;
  const iconSrc = await api.iconPath();
  $('brandIcon').src = iconSrc;
  $('heroIcon').src = iconSrc;
  if (info.installed) $('removeBtn').classList.remove('hidden');
  if (info.uninstalling) {
    setStep(2);
    $('steps').classList.add('hidden');
    $('progressTitle').textContent = 'Удаление YT Mod M3';
    $('statusList').innerHTML = [
      '<div class="status-item"><span class="dot"></span>Ярлыки на рабочем столе и в меню «Пуск»</div>',
      '<div class="status-item"><span class="dot"></span>Файлы приложения</div>'
    ].join('');
    status('Подготовка удаления…', 0);
    api.uninstall();
  } else {
    setStep(0);
  }
}

$('minBtn').onclick = () => api.minimize();
$('closeBtn').onclick = () => api.close();
$('startBtn').onclick = () => { setStep(1); };
$('removeBtn').onclick = () => {
  $('panel-progress').classList.add('active');
  $('panel-welcome').classList.remove('active');
  $('progressTitle').textContent = 'Удаление YT Mod M3';
  $('statusList').innerHTML = [
    '<div class="status-item"><span class="dot"></span>Ярлыки на рабочем столе и в меню «Пуск»</div>',
    '<div class="status-item"><span class="dot"></span>Файлы приложения</div>'
  ].join('');
  status('Подготовка удаления…', 0);
  api.uninstall();
};
$('backBtn').onclick = () => setStep(0);
$('browseBtn').onclick = async () => {
  const dir = await api.chooseDir();
  if (dir) { targetDir = dir; $('dirInput').value = dir; $('dirHint').textContent = ''; }
};
$('dirInput').oninput = () => { targetDir = $('dirInput').value.trim(); };
document.querySelectorAll('.radio-card').forEach((card) => {
  card.onclick = () => {
    mode = card.dataset.mode;
    document.querySelectorAll('.radio-card').forEach((c) => c.classList.toggle('selected', c === card));
  };
});
$('installBtn').onclick = () => {
  targetDir = $('dirInput').value.trim() || info.defaultDir;
  installDirUsed = targetDir;
  setStep(2);
  $('steps').classList.remove('hidden');
  $('progressTitle').textContent = 'Установка YT Mod M3';
  $('statusList').innerHTML = [
    '<div class="status-item"><span class="dot"></span>Подготовка папки</div>',
    '<div class="status-item"><span class="dot"></span>Копирование приложения</div>',
    '<div class="status-item"><span class="dot"></span>Ярлыки на рабочем столе и в меню «Пуск»</div>'
  ].join('');
  status('Подготовка…', 0);
  api.start({ targetDir, mode });
};
$('launchBtn').onclick = () => api.launch(installDirUsed || info.defaultDir);
$('finishBtn').onclick = () => api.close();

api.on('progress', ({ pct, label }) => {
  if (typeof pct === 'number') $('progressFill').style.width = pct + '%';
  if (label) status(label, pct >= 86 ? 2 : pct >= 12 ? 1 : 0);
});
api.on('warn', (msg) => { $('dirHint').textContent = msg; });
api.on('done', (res) => {
  $('progressFill').style.width = '100%';
  $('spinner').style.animation = 'none';
  if (!res.ok) {
    $('progressTitle').textContent = 'Не удалось завершить';
    status('', 0);
    const err = document.createElement('p');
    err.className = 'error-text';
    err.textContent = res.error || 'Неизвестная ошибка';
    $('panel-progress').appendChild(err);
    return;
  }
  if (res.uninstalled) {
    setStep(3);
    $('steps').classList.add('hidden');
    $('doneTitle').textContent = 'Удалено';
    $('doneText').textContent = 'YT Mod M3 удалён с этого компьютера.';
    $('launchBtn').classList.add('hidden');
    return;
  }
  setStep(3);
  $('steps').classList.add('hidden');
  $('doneTitle').textContent = 'Готово!';
  $('doneText').textContent = `YT Mod M3 установлен в ${res.targetDir}. Ярлык добавлен на рабочий стол и в меню «Пуск».`;
});

init();
