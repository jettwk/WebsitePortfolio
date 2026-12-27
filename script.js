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
