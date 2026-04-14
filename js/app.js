// 乐听听 - 老年版极简播放器（支持链接+本地文件）

const audio = document.getElementById('audio-player');
const categories = {
  '戏曲': ['京剧','豫剧','越剧','黄梅戏','评剧','粤剧','昆曲','秦腔','二人转','沪剧'],
  '相声': ['相声','小品','快板','双簧','评书'],
  '新闻': ['新闻','时事','评论','广播'],
  '音乐': ['歌曲','民歌','红歌','老歌','经典'],
  '评书': ['评书','小说','故事','有声书','连载'],
};

let mediaFiles = []; // {name, url, category}
let currentList = [];
let currentIndex = -1;

// === LocalStorage persistence ===
function saveMedia() {
  localStorage.setItem('elderPlayerMedia', JSON.stringify(mediaFiles));
}
function loadMedia() {
  try {
    const data = JSON.parse(localStorage.getItem('elderPlayerMedia') || '[]');
    mediaFiles = data;
  } catch(e) { mediaFiles = []; }
}

// === Navigation ===
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}
function goHome() { showPage('page-home'); }

// === Add Link ===
function showAddLink() {
  showPage('page-add');
  renderLinkList();
}

function addLink() {
  const name = document.getElementById('input-name').value.trim();
  const url = document.getElementById('input-url').value.trim();
  const cat = document.getElementById('input-cat').value;
  
  if (!name || !url) {
    document.getElementById('add-status').textContent = '⚠️ 请填写名称和链接';
    document.getElementById('add-status').style.color = '#c62828';
    return;
  }
  
  mediaFiles.push({ name, url, category: cat });
  saveMedia();
  
  document.getElementById('input-name').value = '';
  document.getElementById('input-url').value = '';
  document.getElementById('add-status').textContent = '✅ 已添加：' + name;
  document.getElementById('add-status').style.color = '#4caf50';
  
  renderLinkList();
}

function removeLink(index) {
  mediaFiles.splice(index, 1);
  saveMedia();
  renderLinkList();
}

function renderLinkList() {
  const container = document.getElementById('link-list');
  if (mediaFiles.length === 0) {
    container.innerHTML = '<div class="empty-msg">还没有内容<br>请添加链接或导入文件 📥</div>';
    return;
  }
  container.innerHTML = mediaFiles.map((f, i) =>
    `<div class="btn-link-item">
      <span class="link-name">${f.name}</span>
      <span class="link-tag">${f.category}</span>
      <button class="btn-link-del" onclick="removeLink(${i})">删除</button>
    </div>`
  ).join('');
}

// === Import local files ===
function importFiles() {
  document.getElementById('file-input').click();
}

function guessCategory(name) {
  for (const [cat, keywords] of Object.entries(categories)) {
    for (const kw of keywords) {
      if (name.includes(kw)) return cat;
    }
  }
  return '其他';
}

function handleFiles(fileList) {
  for (const file of fileList) {
    const url = URL.createObjectURL(file);
    mediaFiles.push({
      name: file.name.replace(/\.[^.]+$/, ''),
      url,
      category: guessCategory(file.name),
    });
  }
  saveMedia();
  alert(`已导入 ${fileList.length} 个文件！`);
}

// === Category browsing ===
function showCategory(cat) {
  currentList = mediaFiles.filter(f => f.category === cat);
  if (currentList.length === 0) {
    currentList = mediaFiles.filter(f => {
      const keywords = categories[cat] || [];
      return keywords.some(kw => f.name.includes(kw));
    });
  }
  document.getElementById('list-title').textContent = cat;
  renderList();
  showPage('page-list');
}

function showAll() {
  currentList = [...mediaFiles];
  document.getElementById('list-title').textContent = '全部内容';
  renderList();
  showPage('page-list');
}

function renderList() {
  const container = document.getElementById('file-list');
  if (currentList.length === 0) {
    container.innerHTML = '<div class="empty-msg">还没有内容哦<br>请先添加链接或导入文件 📥</div>';
    return;
  }
  container.innerHTML = currentList.map((f, i) =>
    `<button class="btn-file" onclick="playItem(${i})">${f.name}<span class="file-tag">${f.category}</span></button>`
  ).join('');
}

// === Player ===
function playItem(index) {
  currentIndex = index;
  const item = currentList[index];
  audio.src = item.url;
  audio.play().catch(e => {
    document.getElementById('now-playing-title').textContent = '播放失败，请检查链接';
  });
  document.getElementById('now-playing-title').textContent = item.name;
  document.getElementById('btn-play').innerHTML = '⏸<br><small>暂停</small>';
  showPage('page-player');
}

function togglePlay() {
  if (audio.paused) {
    audio.play();
    document.getElementById('btn-play').innerHTML = '⏸<br><small>暂停</small>';
  } else {
    audio.pause();
    document.getElementById('btn-play').innerHTML = '▶<br><small>播放</small>';
  }
}

function playPrev() {
  if (currentIndex > 0) playItem(currentIndex - 1);
}

function playNext() {
  if (currentIndex < currentList.length - 1) playItem(currentIndex + 1);
}

function goBack() { showPage('page-list'); }

audio.addEventListener('timeupdate', () => {
  const pct = (audio.currentTime / audio.duration) * 100;
  document.getElementById('progress-fill').style.width = pct + '%';
  document.getElementById('time-current').textContent = fmtTime(audio.currentTime);
  document.getElementById('time-total').textContent = fmtTime(audio.duration);
});

audio.addEventListener('ended', playNext);

function fmtTime(s) {
  if (!s || isNaN(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return m + ':' + (sec < 10 ? '0' : '') + sec;
}

function seek(e) {
  const bar = e.currentTarget;
  const pct = e.offsetX / bar.offsetWidth;
  audio.currentTime = pct * audio.duration;
}

// === Init ===
loadMedia();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
