const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''),
  g = (x, y, s, c) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + c + '</g>',
  svg = (c, v) =>
    '<svg aria-hidden="true" viewBox="' + v + '" preserveAspectRatio="xMidYMid slice">' + c + '</svg>';
const fire =
  '<ellipse rx="30" ry="8" fill="#f83" opacity=".25"/><path d="M-19 3L16 -4M-16 -5L19 3" stroke="#9e502d" stroke-width="8" stroke-linecap="round"/><g class="flame"><path fill="#ff6620" d="M-4 -4Q-23 -10 -12 -33L-8 -23Q1 -31 -4 -47Q12 -39 10 -20L15 -27Q23 -4 -4 -4"/><path fill="#ffd751" d="M-2 -4Q-14 -8 -6 -21L-3 -15L4 -32Q17 -6 -2 -4"/><path fill="#fffad2" d="M-3 -4L2 -18L6 -5Z"/></g>' +
  rep(
    5,
    (i) =>
      '<circle class="spark" style="animation-delay:-' +
      i * 0.37 +
      's" cx="' +
      (i * 4 - 9) +
      '" cy="-31" r="1.6" fill="#ffd661"/>',
  );
const wheel =
  '<g class="spin" stroke="#f5ae58" stroke-width="3"><circle r="24" stroke="#8b492b" stroke-width="8" fill="#20374d"/>' +
  rep(10, (i) => '<path transform="rotate(' + 36 * i + ')" d="M0 0V-28M-5 -28H5"/>') +
  '<circle r="23" fill="none"/><circle r="5" fill="#9c492a"/></g>';
const plant =
  '<path fill="#965045" d="M-22 0V-51H-12V0M4 0V-42H14V0"/><path stroke="#ffad74" stroke-width="5" d="M-22 -45h10M4 -37h10"/>' +
  rep(
    5,
    (i) =>
      '<circle class="smoke" style="animation-delay:-' +
      i * 0.59 +
      's" cx="-17" cy="-54" r="6" fill="#d7b3b3"/>',
  ) +
  '<path fill="#444261" d="M-30 0V-18L-8 -29V-18L14 -29V-18H30V0Z"/>' +
  rep(6, (i) => '<path stroke="#ffb661" stroke-width="5" d="M' + (i * 9 - 24) + ' -13v7"/>');
const cabin =
  '<path fill="#753c39" d="M-32 0V-30L-7 -48L31 -32V0"/><path fill="#492940" d="M8 0V-32H32V0"/><path fill="#d36b3f" d="M-39 -25L-11 -55H10L40 -25H6L-11 -46L-29 -25Z"/><path fill="#ffac57" d="M-39 -25L-11 -55L10 -25H4L-11 -45L-31 -25Z"/><path fill="#ffdb77" d="M-23 -18H-12V0H-23ZM-5 -21H3V-12H-5ZM17 -19H24V-11H17Z"/>';

const emoji = new URLSearchParams(location.search).get('icons') === 'emoji';
const icons = [g(36, 55, 1, fire), g(36, 36, 1, wheel), g(36, 64, 0.92, plant)];
export const illustratedUnit = (i, k) => (!emoji && i === 0 && icons[k] ? svg(icons[k], '0 0 72 72') : null);

// Only rebuild the illustration when the skyline changes, never on every economy tick.
const world = document.createElement('div');
world.className = 'panorama';
world.setAttribute('aria-hidden', 'true');
export function showWorld(header, state) {
  if (world.parentNode !== header) header.prepend(world);
  const era = Math.max(0, state.tabSeen.lastIndexOf(true));
  const owns = (k) => state.units[0][k].gte(1);
  const fireCount = state.units[0][0];
  const camp = fireCount.gte(10) ? 3 : fireCount.gte(3) ? 2 : owns(0) ? 1 : 0;
  const key = [era, camp, owns(1), owns(2)].join('-');
  if (world.dataset.scene === key) return;
  world.dataset.scene = key;
  const sky = [
    ['#403970', '#f58760', '#ffdd87'],
    ['#335879', '#ff9464', '#ffe89b'],
    ['#392e60', '#c05c74', '#ffa868'],
    ['#244772', '#6395bd', '#ffca98'],
    ['#19295a', '#7663b2', '#f99287'],
    ['#101d45', '#5957ad', '#5ee5ec'],
    ['#1b1149', '#913f9c', '#e086ff'],
    ['#0a112f', '#433c96', '#45cadd'],
  ][era];
  let c =
    '<defs><linearGradient id="worldSky" x2="0" y2="1">' +
    sky.map((k, i) => '<stop offset="' + i / 2 + '" stop-color="' + k + '"/>').join('') +
    '</linearGradient><radialGradient id="worldGlow"><stop stop-color="#ffbb41" stop-opacity=".8"/><stop offset="1" stop-color="#ff7221" stop-opacity="0"/></radialGradient></defs><rect width="800" height="224" fill="url(#worldSky)"/>' +
    rep(
      75,
      (i) =>
        '<circle fill="white" opacity=".65" cx="' +
        ((i * 113) % 800) +
        '" cy="' +
        ((i * 37) % 89) +
        '" r="' +
        ((i % 3) * 0.45 + 0.4) +
        '"/>',
    ) +
    '<circle cx="451" cy="86" r="89" fill="url(#worldGlow)"/><circle cx="451" cy="86" r="35" fill="#fff1ae"/>';
  if (era === 7)
    c += g(
      451,
      86,
      1,
      '<g class="spin orbit">' +
        rep(
          3,
          (i) =>
            '<ellipse transform="rotate(' +
            i * 60 +
            ')" rx="69" ry="24" stroke="#fff8cc" stroke-width="2" fill="none" stroke-dasharray="9 3"/>',
        ) +
        '</g>',
    );
  c +=
    '<path fill="#844c68" d="M0 130V51L100 89L180 45L266 99L340 69L447 131L550 74L612 101L710 45L800 80V170Z"/><path fill="#45395a" d="M0 155V85L120 53L280 124L338 100L460 150L598 87L680 98L800 36V165Z"/><path fill="#242640" d="M0 107Q180 93 430 152Q700 80 800 102V224H0Z"/>';
  let tree = (x, y, h) =>
    g(
      x,
      y,
      h,
      '<path fill="#172338" d="M-4 0V-13H-24L-11 -35H-19L-8 -54H-14L0 -84L15 -54H9L20 -35H12L26 -13H4V0Z"/>',
    );
  c += rep(45, (i) => tree(i * 19, 146 + Math.sin(i) * 6, 0.18 + (i % 7) / 21));
  c +=
    '<path fill="#386582" d="M370 140Q543 145 485 165Q458 186 800 194V224H312Q601 169 439 165Q506 144 370 140Z"/><g class="water" stroke="#fdb274" opacity=".8">' +
    rep(
      16,
      (i) => '<path d="M' + (453 + ((i * 31) % 63)) + ' ' + (155 + i * 4) + 'h' + (7 + (i % 5) * 5) + '"/>',
    ) +
    '</g>';

  if (era === 2 || era === 3) {
    c +=
      '<path stroke="#372a40" stroke-width="4" d="M125 129H680"/><path stroke="#372a40" stroke-width="7" stroke-dasharray="3 32" d="M125 134H680"/>';
    c +=
      '<g class="train">' +
      rep(3, (i) =>
        g(
          250 + i * 30,
          124,
          1,
          '<rect width="28" height="12" y="-9" fill="#712f2c"/><path stroke="#ffd47f" stroke-width="5" stroke-dasharray="4 3" d="M2 -4h24"/><circle cx="6" cy="2" r="3"/><circle cx="21" cy="2" r="3"/>',
        ),
      ) +
      '<path fill="#17172d" d="M340 127v-18h12v8h8v-12h6v12h5v10z"/><circle cx="371" cy="121" r="3" fill="#ffe5a5"/></g>';
  }
  if (era === 7)
    c += g(
      534,
      115,
      1,
      '<g class="rocket"><path fill="#fa8556" d="M-4 0L0 21L4 0M-9 0L0 -18L9 0Z"/><path fill="#ffdfb9" d="M-5 0Q-8 -18 0 -28Q8 -18 5 0Z"/><circle cy="-14" r="3" fill="#433775"/></g>',
    );
  if (era >= 4) {
    c += rep(4 + era, (i) =>
      g(
        218 + i * 19,
        151,
        1,
        '<rect width="17" height="' +
          (40 + ((i * 27) % 75)) +
          '" y="-' +
          (40 + ((i * 27) % 75)) +
          '" fill="#182548"/><path class="lights" stroke="#7af8ff" stroke-width="3" stroke-dasharray="3 4" d="M5 -' +
          (32 + ((i * 27) % 75)) +
          'V-5 M12 -25V-5"/>',
      ),
    );
    if (era >= 5)
      c += g(
        569,
        146,
        1,
        '<path fill="#152441" stroke="#81deff" stroke-width="2" d="M-12 0L0 -106L12 0Z"/><circle class="lights" cy="-103" r="5" fill="#ff8ac8"/>',
      );
    if (era === 6)
      c +=
        '<g class="lights" fill="none" stroke="#c0fdff" stroke-width="2"><path d="M310 49L398 26L462 64L569 43L398 26"/><circle cx="398" cy="26" r="5"/><circle cx="462" cy="64" r="4"/></g>';
  } else {
    if (camp >= 2) c += g(299, 150, 0.95, cabin);
    if (camp === 3) c += '<g class="village">' + g(359, 149, 0.57, cabin) + g(233, 156, 0.74, cabin) + '</g>';
    if (era === 1)
      c += rep(5, (i) =>
        g(531 + i * 12, 150, 1, '<path stroke="#fed564" stroke-width="3" d="M0 0V-17L-5 -21M0 -12L5 -17"/>'),
      );
    if (era === 3)
      c += g(
        397,
        157,
        1,
        '<path fill="#83e5f4" stroke="#d2fafa" d="M-8 0L-17 -34L-6 -28L1 -50L8 -31L19 -40L8 0Z"/>',
      );
  }
  if (era === 2 || era === 3 || (owns(2) && era < 4)) c += g(553, 150, 1.35, plant) + g(620, 153, 1, plant);
  if (owns(1)) c += g(505, 158, 0.92, cabin) + g(484, 158, 0.78, wheel);
  c +=
    '<path fill="#372c3a" d="M0 134Q195 141 331 161Q484 189 372 224H0Z"/><path fill="#151d30" d="M0 168L177 190L328 224H0ZM800 150L680 186L510 224H800Z"/>' +
    rep(
      9,
      (i) =>
        tree(i * 24, 177 + (i % 3) * 9, 1 + (i % 4) * 0.32) +
        tree(800 - i * 24, 181 + (i % 4) * 7, 0.81 + (i % 5) * 0.24),
    );
  if (camp)
    c +=
      g(359, 185, 1, '<circle cy="-18" r="68" fill="url(#worldGlow)"/>' + fire) +
      rep(camp, (i) =>
        g(
          243 + i * 34,
          176 + (i % 2) * 13,
          0.8,
          '<g class="villager" style="animation-delay:-' +
            i * 1.67 +
            's"><path d="M0 0V-11" stroke="#1c1929" stroke-width="7"/><circle cy="-15" r="5" fill="#ffc087"/><path fill="#332233" d="M-6 -14Q-6 -25 5 -18L5 -15Z"/></g>',
        ),
      );
  c += rep(36, (i) =>
    g(
      i * 23,
      223 - (i % 4) * 4,
      0.7,
      '<path fill="#10192b" d="M-9 8L-16 -13L-3 -4L0 -19L5 -4L15 -11L9 9Z"/>',
    ),
  );

  c +=
    '<g class="birds" stroke="#392f48" stroke-width="2" fill="none">' +
    rep(3, (i) => g(510 + i * 21, 42 + (i % 2) * 10, 0.7, '<path d="M-11 -5Q-3 -6 0 0Q3 -6 11 -5"/>')) +
    '</g>';
  world.innerHTML = svg(c, '0 0 800 224');
}
