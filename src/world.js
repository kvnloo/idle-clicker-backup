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

// Shared proportions keep the character readable in both the landscape and unit orb.
const suits = ['', '#ffc052', '#ff8553', '#b6f3ff', '#68ffe4', '#80baff', '#f189ff', '#f7f6ff'];
function worker(i, delay = 0) {
  const mining = i <= 2,
    space = i === 7,
    suit = suits[i];
  const tool =
    i === 1
      ? '<path class="shovel" fill="#b9cdde" d="M15 -7l9 -6 6 9-2 5-6 -1Z"/>'
      : '<path fill="#d7ebff" d="M11 -6Q22 -17 35 -18L21 -7L12 5Z"/>';
  const screen = ['', '', '', '#6deaff', '#63ffc6', '#76afff', '#fa99ff'][i];
  return `<g class="worker" style="--delay:-${delay}s">
    <ellipse cy="1" rx="19" ry="3.5" fill="#0c092a" opacity=".45"/>
    <path d="M-8 0l4 -15h8l4 15" fill="none" stroke="#18182e" stroke-width="7" stroke-linecap="round"/>
    <rect x="-13" y="-30" width="11" height="19" rx="3" fill="${space ? '#939acc' : '#442947'}"/>
    <rect x="-8" y="-29" width="16" height="18" rx="4" fill="${suit}"/>
    <path stroke="#253352" stroke-width="3" d="M-8 -15H8"/>
    <g class="nod"><circle cy="-35" r="11" fill="${suit}"/>
    <rect x="-4" y="-40" rx="5" width="15" height="11" fill="${mining ? '#c5774b' : '#132642'}"/>
    <path d="M2 -37h6" stroke="${mining ? '#382330' : '#79f2ff'}" stroke-width="3"/>
    ${mining ? '<path stroke="#ffe68f" stroke-width="4" d="M-11 -38H14"/><circle cx="8" cy="-43" r="3" fill="#fff5cc"/>' : ''}</g>
    ${
      mining
        ? `<g class="swing"><path d="M-4 -36L23 -6" stroke="#efa653" stroke-width="4"/>${tool}
    <path d="M-4 -23L10 -20" stroke="#452a35" stroke-width="7" stroke-linecap="round"/></g>
    <path class="chips" d="M21 -4l3 -4 3 5M31 -7l3 -2 1 5" fill="${suit}"/>`
        : space
          ? `<path stroke="#d2defd" stroke-width="2" d="M19 0V-49"/><path fill="#ff9057" d="M20 -49l17 3-3 9-14 -3Z"/><path stroke="white" stroke-width="6" d="M0 -23L19 -25"/>`
          : `<path stroke="${suit}" stroke-width="6" d="M0 -23l14 5"/><rect x="11" y="-25" width="18" height="12" rx="2" fill="#122040" stroke="${screen}" stroke-width="2"/>
    <path class="lights" stroke="${screen}" stroke-width="2" d="M14 -19h4l2 -3 3 5 3 -2"/>`
    }
  </g>`;
}
const gem =
  '<path fill="#83e5f4" stroke="#d2fafa" d="M-8 0L-17 -34L-6 -28L1 -50L8 -31L19 -40L8 0Z"/><path fill="#368bbe" d="M1 -49L7 -29L1 0Z"/>';
const rack =
  '<rect x="-17" y="-64" width="34" height="64" rx="3" fill="#15203b" stroke="#677bd5" stroke-width="2"/>' +
  rep(6, (j) =>
    g(
      0,
      -58 + j * 10,
      1,
      '<path stroke="#495891" stroke-width="6" d="M-13 0H13"/><circle cx="9" r="2" fill="#62fff7"/><path stroke="#99dfff" d="M-11 0h9"/>',
    ),
  );
const chip =
  '<path stroke="#aaf4e9" stroke-width="5" stroke-dasharray="3 4" fill="#194268" d="M-22 -22H22V22H-22Z"/><rect x="-14" y="-14" width="28" height="28" fill="#34dac2"/><path fill="#176393" d="M-14 -14L14 14H-14Z"/>';
const cart =
  '<path d="M-24 -19L-6 -33L7 -26L14 -30L22 -18Z" fill="#cb7c49"/><path fill="#e7a652" d="M-27 -22H27L20 -5H-20Z"/><path stroke="#56383d" stroke-width="9" stroke-linecap="round" d="M-14 -3h1M13 -3h1"/>';
const rocket =
  '<path fill="#fa8556" d="M-4 0L0 21L4 0M-9 0L0 -18L9 0Z"/><path fill="#ffdfb9" d="M-5 0Q-8 -18 0 -28Q8 -18 5 0Z"/><circle cy="-14" r="3" fill="#433775"/>';
const lab =
  '<path fill="#322e55" stroke="#bd97ff" stroke-width="3" d="M-34 0V-18A34 34 0 0 1 34 -18V0Z"/><path fill="none" stroke="#faacff" stroke-width="5" d="M-28 -17H28"/><path fill="#1b1945" d="M-8 0V-16H8V0"/>';
const machines = [
  '',
  cart,
  '<path fill="#191127" stroke="#dd7b48" stroke-width="6" d="M-25 0V-33Q0 -61 25 -33V0"/><path stroke="#ffe09e" stroke-width="3" d="M-13 0L-3 -24M13 0L3 -24"/>',
  plant,
  g(0, -25, 1, chip),
  rack,
  lab,
  g(0, -8, 1.7, rocket),
];
const projects = [
  '',
  '<path stroke="#412c35" stroke-width="15" stroke-linecap="round" d="M-28 -6H8"/><path fill="#ffb13b" d="M-31 -13V-26H-19V-44H3L9 -13Z"/><path fill="#4d616c" d="M-15 -28V-40H-1L2 -28Z"/><path fill="none" stroke="#ffb13b" stroke-width="7" d="M6 -20L24 -58L45 -15"/><path fill="#402638" d="M47 -19L54 -8L30 -6Z"/>',
  g(-20, -4, 0.74, cabin) + g(15, 0, 0.9, cabin),
  g(-13, 0, 1, plant) + g(14, 0, 0.73, gem),
  g(0, 0, 1, plant) + g(0, -17, 0.48, chip),
  g(-18, 0, 0.84, rack) + g(17, 0, 1, rack),
  g(0, 0, 0.95, lab) +
    '<path class="lights" stroke="#dfbfff" stroke-width="2" fill="none" d="M-27 -67L0 -90L27 -67L0 -53ZM0 -90V-53"/>',
  '<g class="spin orbit">' +
    rep(
      3,
      (j) =>
        '<ellipse transform="rotate(' +
        j * 60 +
        ')" rx="34" ry="14" fill="none" stroke="#f9cc74" stroke-width="3" stroke-dasharray="5 3"/>',
    ) +
    '<circle r="12" fill="#fff4c8"/></g>',
];
function worksite(i, crew, equipped, advanced) {
  let scene = '';
  if (i === 1)
    scene +=
      '<path fill="#596575" d="M0 123L252 38L364 99L540 56L800 135V198H0Z"/><g class="birds" stroke="#48334b" stroke-width="2" fill="none"><path d="M448 49q7 0 10 5q3 -5 10 -5M480 55q7 0 10 5q3 -5 10 -5"/></g>';
  if (i === 1) {
    scene +=
      '<path fill="#467064" d="M0 84Q123 21 273 105T573 92T800 110V224H0Z"/><path fill="#996043" stroke="#b8bc59" stroke-width="9" d="M-12 105H220L274 132H475L528 97H820V242H-12Z"/><path fill="#593638" d="M0 120H196L273 148H492L552 114H800V224H0Z"/><path fill="#b87449" d="M0 138L174 130L299 166L519 157L641 127L800 155V224H0Z"/>';
    scene += rep(12, (j) =>
      g(185 + j * 34, 177 + (j % 3) * 9, 1, '<path fill="#6f3e39" d="M-10 1L-4 -6L5 -9L13 0Z"/>'),
    );
  } else if (i === 2) {
    scene +=
      '<path fill="#36263c" d="M0 0H360L321 45L258 67L234 146H535L575 61L642 42L698 0H800V224H0Z"/><path fill="#161831" d="M0 0H220L199 81L229 165L608 160L665 58L800 0V224H0Z"/>';
    scene += rep(9, (j) =>
      g(
        152 + 60 * j,
        141 + (j % 3) * 10,
        0.44,
        '<path fill="#ee844e" d="M-18 0L-8 -28L16 -33L26 0Z"/><path fill="#ffca66" d="M-8 -28L16 -33L5 -19Z"/>',
      ),
    );
    scene +=
      '<path fill="#73454a" d="M0 167L800 145V224H0Z"/><path d="M0 194H800" stroke="#cd8857" stroke-width="7" stroke-dasharray="9 16"/>';
  } else if (i === 3) {
    scene +=
      '<path fill="#1d3450" d="M0 90L190 34L320 161L638 59L800 114V224H0Z"/>' +
      rep(12, (j) => g(118 + 51 * j, 154, 0.5 + ((j * 7) % 11) * 0.15, gem)) +
      '<path fill="#385778" d="M0 157L800 139V224H0Z"/>';
  } else if (i === 7) {
    scene +=
      '<path fill="#7378ac" d="M0 94L191 134L284 92L408 144L595 101L800 134V224H0Z"/><path fill="#373568" d="M0 158Q370 119 800 160V224H0Z"/>' +
      rep(9, (j) =>
        g(
          145 + 60 * j,
          154 + ((j * 29) % 52),
          1,
          '<ellipse rx="23" ry="6" fill="#292954" stroke="#aaa2ec" stroke-width="1.5"/>',
        ),
      );
  } else {
    scene +=
      '<path fill="#151c3c" d="M0 0H800V22H0ZM0 133H800V224H0Z"/>' +
      rep(10, (j) =>
        g(
          52 + 78 * j,
          0,
          1,
          '<path stroke="#27294e" stroke-width="9" d="M0 0V134"/><path stroke="#677cb9" d="M0 134L-99 224"/>',
        ),
      );
    scene += '<path fill="none" stroke="#7eb6ee" stroke-width="2" d="M0 133H800M0 152H800M0 187H800"/>';
    if (i === 4)
      scene +=
        '<path stroke="#26314d" stroke-width="20" d="M0 120H800"/><g class="conveyor">' +
        rep(12, (j) => g(j * 80, 114, 0.41, chip)) +
        '</g>' +
        rep(3, (j) =>
          g(
            290 + j * 114,
            23,
            1,
            '<path stroke="#78dcef" stroke-width="12" fill="none" d="M0 0V25L22 48V62"/><path class="lights" stroke="#41fff0" stroke-width="2" d="M22 62V89"/>',
          ),
        );
    if (i === 5)
      scene += rep(11, (j) =>
        g(
          148 + 48 * j,
          132,
          1.28,
          rack +
            '<path class="lights" style="animation-delay:-' +
            j * 0.32 +
            's" d="M-9 -70h18" stroke="#50ffce" stroke-width="3"/>',
        ),
      );
    if (i === 6)
      scene += g(
        414,
        80,
        1,
        '<g class="spin orbit">' +
          rep(
            6,
            (j) =>
              '<ellipse transform="rotate(' +
              j * 30 +
              ')" rx="46" ry="17" stroke="#ffd3ff" fill="none" stroke-width="2"/>',
          ) +
          '</g><circle class="lights" r="15" fill="#fff5ff"/>',
      );
  }
  if (advanced) scene += g(242, i === 7 ? 108 : 153, 1.12, projects[i]);
  if (equipped)
    scene +=
      '<g class="equipment">' +
      g(521, 163, 1.28, i === 7 ? '<g class="rocket">' + machines[i] + '</g>' : machines[i]) +
      '</g>';
  scene += rep(crew, (j) =>
    g([384, 305, 456][j], [187, 170, 181][j], j === 0 ? 1.17 : 0.91, worker(i, j * 0.4)),
  );
  return scene + '<path fill="#0e1429" opacity=".74" d="M0 166L229 202L431 215L635 188L800 157V224H0Z"/>';
}

const emoji = new URLSearchParams(location.search).get('icons') === 'emoji';
const icons = [g(36, 55, 1, fire), g(36, 36, 1, wheel), g(36, 64, 0.92, plant)];
export function illustratedUnit(i, k) {
  if (emoji) return null;
  const art =
    i === 0
      ? icons[k]
      : k === 0
        ? g(26, 60, 1, worker(i))
        : k === 1
          ? g(36, 64, 0.92, machines[i])
          : k === 2
            ? g(33, i === 7 ? 36 : 63, 0.66, projects[i])
            : null;
  return art ? svg(art, '0 0 72 72') : null;
}

const world = document.createElement('div');
world.className = 'panorama';
world.setAttribute('aria-hidden', 'true');
export function showWorld(header, state, era) {
  if (world.parentNode !== header) header.prepend(world);
  const units = state.units[era];
  const owns = (k) => units[k].gte(1);
  const camp = units[0].gte(10) ? 3 : units[0].gte(3) ? 2 : owns(0) ? 1 : 0;
  const key = [era, camp, owns(1), owns(2)].join('-');
  if (world.dataset.scene === key) return;
  world.dataset.scene = key;
  world.dataset.tab = String(era);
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
    (era >= 4 && era <= 6
      ? '<path stroke="#9defff" stroke-width="5" d="M250 28H371M441 28H562"/>'
      : '<circle cx="451" cy="86" r="89" fill="url(#worldGlow)"/><circle cx="451" cy="86" r="35" fill="#fff1ae"/>');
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
  if (era !== 0) {
    c += worksite(era, camp, owns(1), owns(2));
    if (era === 2 && owns(2)) {
      c += '<g transform="translate(0 -34)">';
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
        '<path fill="#17172d" d="M340 127v-18h12v8h8v-12h6v12h5v10z"/><circle cx="371" cy="121" r="3" fill="#ffe5a5"/></g></g>';
    }

    world.innerHTML = svg(c, '0 0 800 224');
    return;
  }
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

  if (camp >= 2) c += g(299, 150, 0.95, cabin);
  if (camp === 3) c += '<g class="village">' + g(359, 149, 0.57, cabin) + g(233, 156, 0.74, cabin) + '</g>';
  if (owns(2)) c += g(553, 150, 1.35, plant) + g(620, 153, 1, plant);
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
