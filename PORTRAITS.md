# Card portraits

All card portraits are original painted caricatures (Hearthstone-card-art style) generated with Gemini (`gemini-2.5-flash-image`) by `tools/gen_portraits.py` from the roster in `tools/portraits.json`, saved as 512×512 webp in `src/img/cartoon/`. The previous Wikipedia/Commons photos were removed.

**Rules**

- **Deceased / mythological** → caricature redrawn from their public-domain/Commons photo or artwork; real name kept.
- **Living** → parody only: invented pun name + epithet, a satirical archetype design described in text (the photo is never sent to the model), and a joke flavor line. No living person's real name ships in the game.

Counts: **50 deceased/mythological** (3 myth), **47 living → parody**, 97 total (96 unit cards + Tim Cook's logistics card; other logistics cards reuse unit-card people).

Living/deceased status reflects public knowledge as of mid-2026 (not re-verified live). If a parodied person dies, they can stay parodied; if a listed-deceased status is wrong, switch the entry to `living` with a `slug`/`design` and regenerate.

| Original | In game | Epithet | Status | Reasoning |
|---|---|---|---|---|
| Prometheus | Prometheus |  | mythological | Mythological figure |
| Vitruvius | Vitruvius |  | deceased | Died c. 15 BC |
| Thomas Edison | Thomas Edison |  | deceased | Died 1931 |
| Nikola Tesla | Nikola Tesla |  | deceased | Died 1943 |
| Herbert Hoover | Herbert Hoover |  | deceased | Died 1964 |
| Piero Ginori Conti | Piero Ginori Conti |  | deceased | Died 1939 |
| Bill Gates | Bill Grates | Patch-Tuesday Philanthropist | living → parody | Living (b. 1955) |
| Edmond Becquerel | Edmond Becquerel |  | deceased | Died 1891 |
| Lyman Spitzer | Lyman Spitzer |  | deceased | Died 1997 |
| Paul Dirac | Paul Dirac |  | deceased | Died 1984 |
| Freeman Dyson | Freeman Dyson |  | deceased | Died 2020 |
| Nikolai Kardashev | Nikolai Kardashev |  | deceased | Died 2019 |
| Gaia | Gaia |  | mythological | Mythological figure |
| Imhotep | Imhotep |  | deceased | Died c. 2600 BC |
| Warren Buffett | Warren Buffet-Table | Oracle of All-You-Can-Eat | living → parody | Living (b. 1930) |
| Benjamin Holt | Benjamin Holt |  | deceased | Died 1920 |
| Daniel C. Jackling | Daniel C. Jackling |  | deceased | Died 1956 |
| Michelangelo | Michelangelo |  | deceased | Died 1564 |
| Marc Isambard Brunel | Marc Isambard Brunel |  | deceased | Died 1849 |
| Gutzon Borglum | Gutzon Borglum |  | deceased | Died 1941 |
| Edwin Drake | Edwin Drake |  | deceased | Died 1880 |
| Walter Munk | Walter Munk |  | deceased | Died 2019 |
| Carl Sagan | Carl Sagan |  | deceased | Died 1996 |
| Jules Verne | Jules Verne |  | deceased | Died 1905 |
| Hephaestus | Hephaestus |  | mythological | Mythological figure |
| Georgius Agricola | Georgius Agricola |  | deceased | Died 1555 |
| Andrew Carnegie | Andrew Carnegie |  | deceased | Died 1919 |
| Gina Rinehart | Gina Rhinoheart | Iron-Ore Dowager | living → parody | Living (b. 1954) |
| Andrew Forrest | Drew Thicket | Iron-to-Hydrogen Bushwhacker | living → parody | Living (b. 1961) |
| Mark Cutifani | Mork Cutafan | Diamond-Pit Diplomat | living → parody | Living (b. 1958) |
| Malcom McLean | Malcom McLean |  | deceased | Died 2001 |
| Ivan Glasenberg | Ivan Glassberg | Commodity Kingpin | living → parody | Living (b. 1957) |
| Konstantin Tsiolkovsky | Konstantin Tsiolkovsky |  | deceased | Died 1935 |
| Peter Diamandis | Peter Diamond-Hands | Abundance Evangelist | living → parody | Living (b. 1961) |
| Neil Armstrong | Neil Armstrong |  | deceased | Died 2012 |
| Jeff Bezos | Geoff Bayzos | Prime Overlord of Two-Day Shipping | living → parody | Living (b. 1964) |
| Jöns Jacob Berzelius | Jöns Jacob Berzelius |  | deceased | Died 1848 |
| Jan Czochralski | Jan Czochralski |  | deceased | Died 1953 |
| Frederick Terman | Frederick Terman |  | deceased | Died 1982 |
| William Shockley | William Shockley |  | deceased | Died 1989 |
| Robert Noyce | Robert Noyce |  | deceased | Died 1990 |
| Gordon Moore | Gordon Moore |  | deceased | Died 2023 |
| Steve Jobs | Steve Jobs |  | deceased | Died 2011 |
| Andy Grove | Andy Grove |  | deceased | Died 2016 |
| Federico Faggin | Fredo Fab-in | Microchip Maestro | living → parody | Living (b. 1941) |
| Gerard K. O'Neill | Gerard K. O'Neill |  | deceased | Died 1992 |
| Wernher von Braun | Wernher von Braun |  | deceased | Died 1977 |
| Fred Hoyle | Fred Hoyle |  | deceased | Died 2001 |
| Pat Gelsinger | Pat Gelbringer | Foundry Prophet | living → parody | Living (b. 1961) |
| Morris Chang | Maurice Chung | Fab Patriarch | living → parody | Living (b. 1931) |
| Andy Bechtolsheim | Andy Checktolsheim | Angel of the Blank Cheque | living → parody | Living (b. 1955) |
| Peter Wennink | Pieter Wink-Ink | Lithography Lord | living → parody | Living (b. 1957) |
| Lisa Su | Leesa Soo | Queen of the Comeback | living → parody | Living (b. 1969) |
| Jim Keller | Kim Jeller | Wandering Chip Architect | living → parody | Living (b. 1958) |
| Cristiano Amon | Christo Almond | Modem Maestro | living → parody | Living (b. 1970) |
| Rene Haas | René Haze | Instruction-Set Landlord | living → parody | Living (b. 1962) |
| Hock Tan | Hawk Tanner | Acquisition Raptor | living → parody | Living (b. 1953) |
| John Preskill | Jon Qubitskill | Quantum Bet-Settler | living → parody | Living (b. 1953) |
| Gwynne Shotwell | Gwen Shotswell | Mission-Control Matriarch | living → parody | Living (b. 1963) |
| Masayoshi Son | Moneyoshi Sun | Vision Fund Visionary | living → parody | Living (b. 1957) |
| Linus Torvalds | Lionus Thorvolts | Kernel Curmudgeon | living → parody | Living (b. 1969) |
| Michael Dell | Michael Deli | Beige-Box Butcher | living → parody | Living (b. 1965) |
| Jensen Huang | Jensen Hwang | Leather-Jacket Overlord | living → parody | Living (b. 1963) |
| Andy Jassy | Andy Jazzy | Cloud Conductor | living → parody | Living (b. 1968) |
| Satya Nadella | Sotya Noodella | Cloud-First Zen Master | living → parody | Living (b. 1967) |
| Larry Ellison | Larry Yachtison | Database Sea Captain | living → parody | Living (b. 1944) |
| Sundar Pichai | Sundar Pitch-AI | Gentle Search Steward | living → parody | Living (b. 1972) |
| Mark Zuckerberg | Mork Zuckerbot | Metaverse Lizard-King | living → parody | Living (b. 1984) |
| Larry Page | Barry Pagerank | Moonshot Recluse | living → parody | Living (b. 1973) |
| Sergey Brin | Sergio Brine | Rollerblading Moonshot Baron | living → parody | Living (b. 1973) |
| Jeff Dean | Geoff Deanly | The Compiler Who Compiles Himself | living → parody | Living (b. 1968) |
| Douglas Adams | Douglas Adams |  | deceased | Died 2001 |
| Alan Turing | Alan Turing |  | deceased | Died 1954 |
| Fei-Fei Li | Fay-Fay Lee | Godmother of the Labeled Pixel | living → parody | Living (b. 1976) |
| Ilya Sutskever | Ilya Safeskever | Feel-the-AGI Mystic | living → parody | Living (b. 1986) |
| Andrej Karpathy | Andrey Carpathian | Vibe-Coding Sensei | living → parody | Living (b. 1986) |
| Demis Hassabis | Dennis Hasabiscuit | Protein-Folding Grandmaster | living → parody | Living (b. 1976) |
| Sam Altman | Sam Alt-Tab | Hype-Cycle Shepherd | living → parody | Living (b. 1985) |
| Dario Amodei | Mario Amo-Delay | Responsible-Scaling Monk | living → parody | Living (b. 1983) |
| Geoffrey Hinton | Geoff Hint-On | Regretful Godfather of AI | living → parody | Living (b. 1947) |
| Yann LeCun | Yann LeConvnet | Contrarian of Convolutions | living → parody | Living (b. 1960) |
| Mustafa Suleyman | Moose Solomon | Coming-Wave Surfer | living → parody | Living (b. 1984) |
| Ray Kurzweil | Ray Kurzweird | Singularity Timekeeper | living → parody | Living (b. 1948) |
| Nick Bostrom | Nik Bossdoom | Paperclip Prophet | living → parody | Living (b. 1973) |
| Yuri Gagarin | Yuri Gagarin |  | deceased | Died 1968 |
| Elon Musk | Melon Tusk | Chief Meme Officer | living → parody | Living (b. 1971) |
| Olaf Stapledon | Olaf Stapledon |  | deceased | Died 1950 |
| Sergei Korolev | Sergei Korolev |  | deceased | Died 1966 |
| Robert Zubrin | Bob Zoombrin | Mars-Direct Evangelist | living → parody | Living (b. 1952) |
| Stephen Hawking | Stephen Hawking |  | deceased | Died 2018 |
| Kip Thorne | Skip Wormthorn | Wormhole Consultant to Hollywood | living → parody | Living (b. 1940) |
| Edwin Hubble | Edwin Hubble |  | deceased | Died 1953 |
| Charles Messier | Charles Messier |  | deceased | Died 1817 |
| Vera Rubin | Vera Rubin |  | deceased | Died 2016 |
| Gérard de Vaucouleurs | Gérard de Vaucouleurs |  | deceased | Died 1995 |
| Hugh Everett III | Hugh Everett III |  | deceased | Died 1982 |
| Tim Cook | Tom Cookbook | Supply-Chain Maestro | living → parody | Living (b. 1960) |

Regenerate: `python3 tools/gen_portraits.py <slug> --force` (deceased entries need their original photo restored from git history first: `git show <commit-before-removal>:src/img/<src>`). Contact sheet: `python3 tools/portrait_sheet.py`.

## Warren Buffett correction
Warren Buffett died December 1, 2026 (Reuters). Replaced the buffet parody with a respectful historical cartoon, real name, title The Oracle of Omaha and flavor Patient capital. Lasting value. Internal asset slug retained for compatibility. Earlier living classification and parody mapping are superseded.
