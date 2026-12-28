document.documentElement.classList.add('js');

// Mobile menu
const burger = document.getElementById('burger-menu');
const links = document.getElementById('nav-links');

function setMenu(open) {
  links.classList.toggle('show', open);
  burger.setAttribute('aria-expanded', open);
  burger.textContent = open ? 'Close' : 'Menu';
}

burger.addEventListener('click', () => setMenu(!links.classList.contains('show')));
links.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setMenu(false);
});

// Typing animation. It starts with the first phrase already written in the page.
const typing = document.getElementById('typing');
const phrases = [
  'a document layout specialist.',
  'a problem solver.',
  'a web developer.',
  'a lifelong gamer.',
  'an entrepreneur.',
  'always learning.',
];

if (typing && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let phrase = 0;
  let length = phrases[0].length;
  let deleting = true;

  const type = () => {
    length += deleting ? -1 : 1;
    typing.textContent = phrases[phrase].slice(0, length);
    let wait = deleting ? 28 : 65;
    if (!deleting && length === phrases[phrase].length) {
      deleting = true;
      wait = 2600;
    } else if (deleting && length === 0) {
      deleting = false;
      phrase = (phrase + 1) % phrases.length;
      wait = 250;
    }
    setTimeout(type, wait);
  };
  setTimeout(type, 4000);
}

// Skill patches: show the text of the chosen patch in the panel
const readout = document.getElementById('readout');

if (readout) {
  const patches = document.querySelectorAll('.patch');
  const show = (patch) => {
    patches.forEach((p) => p.setAttribute('aria-pressed', p === patch));
    readout.querySelector('h3').textContent = patch.dataset.title;
    readout.querySelector('p').textContent = patch.nextElementSibling.textContent;
  };
  patches.forEach((patch) => patch.addEventListener('click', () => show(patch)));
  show(patches[0]);
  readout.hidden = false;
  document.querySelector('.hint').hidden = false;
}

// Days counters on the Career page
function dayNumber(text) {
  // Months without a day are counted from the middle of the month
  const [year, month, day = 15] = text.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
}

function showDays(el) {
  const { start, end } = el.dataset;
  const now = new Date();
  const last = end ? dayNumber(end) : Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  const exact = [start, end].every((d) => !d || d.length === 10);
  let days = last - dayNumber(start) + 1;
  if (!exact) days = Math.round(days / 10) * 10;

  const label = `${exact ? '' : 'About '}${days.toLocaleString('en-US')} days${end ? ' on the job' : ' and counting'}`;
  if (el.getAttribute('aria-label') === label) return;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', label);
  el.classList.toggle('live', !end);

  const part = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const digits = document.createElement('span');
  digits.className = 'digits';
  digits.append(...[...String(days)].map((d) => part('b', d)));
  el.replaceChildren(...(exact ? [] : [part('span', 'About')]), digits, part('span', end ? 'days on the job' : 'days and counting'));
  el.hidden = false;
}

const counters = document.querySelectorAll('.days');
if (counters.length) {
  const refresh = () => counters.forEach(showDays);
  refresh();
  setInterval(refresh, 60000); // rolls over at midnight if the page is left open
}
