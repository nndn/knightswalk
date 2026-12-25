const $ = id => document.getElementById(id);
const root = document.documentElement, themeButton = $('theme');
const board = $('board'), piece = $('piece'), play = $('play'), size = $('size');
const trail = $('trail').firstElementChild;
const moves = [[1,2],[1,-2],[-1,2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]];
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

function setTheme(theme, persist) {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const next = theme === 'dark' ? 'light' : 'dark';
  themeButton.textContent = theme === 'dark' ? '☀ Light' : '☾ Dark';
  themeButton.setAttribute('aria-label', 'Switch to ' + next + ' mode');
  if (persist) localStorage.setItem('knightswalk-theme', theme);
}
setTheme(root.dataset.theme === 'light' ? 'light' : 'dark');
themeButton.onclick = () => setTheme(root.dataset.theme === 'light' ? 'dark' : 'light', true);
const scheme = matchMedia('(prefers-color-scheme: light)');
scheme.addEventListener?.('change', event => {
  if (!localStorage.getItem('knightswalk-theme')) setTheme(event.matches ? 'light' : 'dark');
});

// Backtrack as in the original walk. On larger boards try exits with
// fewer onward moves first. Yield periodically so reset stays responsive.
async function solve(n, start, token) {
  if (n < 5 || (n % 2 && start % 2)) return null;
  const edges = Array.from({length:n*n}, (_, i) => moves
    .map(([dx,dy]) => [i%n + dx, Math.floor(i/n) + dy])
    .filter(([x,y]) => x>=0 && y>=0 && x<n && y<n)
    .map(([x,y]) => y*n+x));
  const seen = new Set(), path = [];
  const available = i => edges[i].filter(j => !seen.has(j));
  let calls = 0;
  async function walk(i) {
    if (++calls % 8192 === 0) await delay(0);
    if (token !== generation) return false;
    seen.add(i);
    path.push(i);
    if (path.length === n*n) return true;
    const next = available(i);
    if (n > 5) next.sort((a,b) => available(a).length - available(b).length);
    for (const j of next) if (await walk(j)) return true;
    path.pop();
    seen.delete(i);
    return false;
  }
  return await walk(start) ? path : null;
}

let n, origin, cells, generation = 0, state, route, step, flight;
function point(i) { return [i%n, Math.floor(i/n)]; }
function position(i) {
  const [x,y] = point(i);
  return 'translate('+x*100+'%,'+y*100+'%)';
}
function visit(i) {
  if (step) cells[route[step-1]].classList.remove('active');
  cells[i].classList.add('visited','active');
  cells[i].firstChild.textContent = ++step;
  piece.style.transform = position(i);
  trail.setAttribute('points', route.slice(0,step).map(j => point(j).map(v=>v+.5).join(',')).join(' '));
  $('score').value = step+' / '+n*n;
}
function reset(i) {
  generation++;
  flight?.cancel();
  flight = null;
  origin = i;
  route = [i];
  step = 0;
  state = 'ready';
  play.textContent = '▶  Start tour';
  $('status').textContent = 'Pick a starting square or play from here.';
  for (const cell of cells) {
    cell.classList.remove('visited','active');
    cell.firstChild.textContent = '';
  }
  visit(i);
}
function build() {
  n = Number(size.value);
  board.style.setProperty('--n', n);
  board.style.gridTemplateColumns = 'repeat('+n+',1fr)';
  board.style.gridTemplateRows = board.style.gridTemplateColumns;
  $('trail').setAttribute('viewBox','0 0 '+n+' '+n);
  board.querySelectorAll('button').forEach(cell => cell.remove());
  cells = Array.from({length:n*n}, (_,i) => {
    const [x,y] = point(i);
    const cell = document.createElement('button');
    cell.className = 'cell'+((x+y)%2?' dark':'');
    cell.setAttribute('aria-label','Start at '+String.fromCharCode(65+x)+(n-y));
    cell.append(document.createElement('span'));
    cell.onclick = () => reset(i);
    board.append(cell);
    return cell;
  });
  reset(0);
}
function running() {
  state = 'playing';
  play.textContent = 'Ⅱ  Pause';
  $('status').textContent = 'Following the knight’s path…';
}
async function start() {
  reset(origin);
  const token = generation;
  state = 'search';
  play.textContent = 'Cancel';
  $('status').textContent = 'Finding a tour…';
  const path = await solve(n, origin, token);
  if (generation !== token) return;
  if (!path) {
    reset(origin);
    $('status').textContent = n<5 ? 'No tour exists. Choose 5 × 5 or larger.' : 'No tour from this square. Try a corner.';
    return;
  }
  route = path;
  running();
  while (step < path.length) {
    const from = position(path[step-1]), to = position(path[step]);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    flight = piece.animate(reduced ? [{transform:from},{transform:from}] : [
      {transform:from, offset:0}, {transform:from, offset:.22},
      {transform:'translate('+point(path[step]).map((v,k) =>
        (v+point(path[step-1])[k])*50-(k?27:0)+'%').join(',')+') scale(1.18)',offset:.61},
      {transform:to}
    ], {duration:660,easing:'ease-in-out'});
    flight.playbackRate = Number($('speed').value);
    try { await flight.finished; } catch { return; }
    if (generation !== token) return;
    visit(path[step]);
  }
  flight = null;
  state = 'done';
  play.textContent = '▶  Replay';
  $('status').textContent = '✦  Tour complete in '+(step-1)+' moves!';
}
play.onclick = () => {
  if (state === 'search') reset(origin);
  else if (state === 'playing') {
    flight.pause();
    state = 'paused';
    play.textContent = '▶  Resume';
    $('status').textContent = 'Tour paused.';
  } else if (state === 'paused') {
    running();
    flight.play();
  } else start();
};
$('reset').onclick = () => reset(origin);
$('speed').onchange = () => { if (flight) flight.updatePlaybackRate(Number($('speed').value)); };
for (let i=3; i<=10; i++) size.add(new Option(i+' × '+i,i,false,i===5));
size.onchange = build;
build();
