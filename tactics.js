const maps = {
  Ascent: { lanes: ['A Main', 'Mid', 'B Main'], a: 'Tree', b: 'Market' },
  Bind: { lanes: ['A Short', 'Téléporteur', 'B Long'], a: 'U-Hall', b: 'Hookah' },
  Breeze: { lanes: ['A Main', 'Mid', 'B Main'], a: 'A Hall', b: 'B Tunnel' },
  Fracture: { lanes: ['A Main', 'Spawn défense', 'B Main'], a: 'Dish', b: 'Arcade' },
  Haven: { lanes: ['A Long', 'Garage', 'C Long'], a: 'A Short', b: 'C Link', second: 'C' },
  Icebox: { lanes: ['A Main', 'Mid', 'B Green'], a: 'Rafters', b: 'Kitchen' },
  Lotus: { lanes: ['A Main', 'B Main', 'C Mound'], a: 'A Rubble', b: 'C Bend', second: 'C' },
  Pearl: { lanes: ['A Main', 'Mid', 'B Long'], a: 'Art', b: 'B Link' },
  Split: { lanes: ['A Main', 'Mid', 'B Main'], a: 'A Ramps', b: 'B Heaven' },
  Sunset: { lanes: ['A Main', 'Mid', 'B Main'], a: 'A Elbow', b: 'B Market' },
  Abyss: { lanes: ['A Main', 'Mid', 'B Main'], a: 'A Tower', b: 'B Tower' },
  Corrode: { lanes: ['A Main', 'Mid', 'B Main'], a: 'A Link', b: 'B Link' }
};

const roles = {
  duelist: { label: 'Duelliste', icon: 'bolt' },
  controller: { label: 'Contrôleur', icon: 'cloud' },
  initiator: { label: 'Initiateur', icon: 'target' },
  sentinel: { label: 'Sentinelle', icon: 'shield' }
};

const agents = {
  Astra: 'controller', Breach: 'initiator', Brimstone: 'controller', Chamber: 'sentinel',
  Clove: 'controller', Cypher: 'sentinel', Deadlock: 'sentinel', Fade: 'initiator',
  Gekko: 'initiator', Harbor: 'controller', Iso: 'duelist', Jett: 'duelist', 'KAY/O': 'initiator',
  Killjoy: 'sentinel', Neon: 'duelist', Omen: 'controller', Phoenix: 'duelist', Raze: 'duelist',
  Reyna: 'duelist', Sage: 'sentinel', Skye: 'initiator', Sova: 'initiator', Tejo: 'initiator',
  Veto: 'sentinel', Viper: 'controller', Vyse: 'sentinel', Waylay: 'duelist', Yoru: 'duelist',
  Miks: 'controller'
};

const sideLabel = { defense: 'Défense', attack: 'Attaque' };
const opposite = { defense: 'attack', attack: 'defense' };
const starter = ['Jett', 'Omen', 'Sova', 'Killjoy', 'KAY/O'];

function getScore(history) {
  const wins = history.filter(round => round.result === 'win').length;
  return { wins, losses: history.length - wins };
}

function getMatch(config, history) {
  const { wins, losses } = getScore(history);
  const number = history.length + 1;
  const finished = Math.max(wins, losses) >= 13 && Math.abs(wins - losses) >= 2;
  const side = number <= 12 || (number >= 25 && number % 2 === 1)
    ? config.side
    : opposite[config.side];
  return { wins, losses, number, side, finished, overtime: number >= 25 };
}

function tacticalOptions(config, side) {
  const map = maps[config.map];
  const [a, mid, b] = map.lanes;
  const second = map.second || 'B';
  const picks = role => config.agents.filter(agent => agents[agent] === role);
  const [entry] = picks('duelist');
  const [smoke] = picks('controller');
  const [info] = picks('initiator');
  const [anchor] = picks('sentinel');
  const recon = {
    Sova: 'sa flèche de reconnaissance',
    Fade: 'son Hanteur',
    Skye: 'son éclaireur',
    Gekko: 'Dizzy',
    Tejo: 'son drone',
    'KAY/O': 'son couteau'
  };
  const scout = lane => {
    if (recon[info]) return `${info} prend l’info vers ${lane} avec ${recon[info]}.`;
    if (info) return `${info} aide à déloger les angles vers ${lane} avant le contact.`;
    return `Prends l’info vers ${lane} à deux, avec un joueur prêt à reprendre le duel.`;
  };
  const block = lane => smoke
    ? `${smoke} coupe la vision vers ${lane} au signal.`
    : `Contournez ou évitez la ligne de vue vers ${lane} si personne ne peut la couper.`;
  const lead = lane => entry
    ? `${entry} passe en premier par ${lane}, avec un partenaire assez proche pour reprendre le duel.`
    : `Un binôme avance par ${lane}, avec un joueur prêt à reprendre le duel.`;
  const hold = lane => anchor
    ? `${anchor} ancre le site ${second} et annonce le contact vers ${lane}.`
    : `Un joueur ancre le site ${second} et annonce le contact vers ${lane}.`;
  const make = (title, type, description, zones, steps) => ({ title, type, description, zones, steps });
  const thirdSite = map.second ? ' Un joueur garde aussi l’accès au site B.' : '';

  if (side === 'defense') return [
    make('Défense équilibrée', 'Standard', `Couvre les entrées et garde un joueur mobile pour renforcer le premier site menacé.${thirdSite}`, [0, 1, 2], [
      scout(mid), hold(b), `Garde un joueur vers ${map.a} pour renforcer le site A ou pivoter après confirmation du spike.`
    ]),
    make(`Reprise du site ${second}`, 'Reprise', `Si l’entrée ${b} cède, recule et attends les renforts pour reprendre ensemble.`, [2, 1], [
      hold(b), block(map.b), 'Attendez que les renforts soient en place avant de reprendre le site par deux accès.'
    ]),
    make('Info et repli', 'Prise d’info', `Lis le début de manche vers ${a}, puis joue la réaction avec le reste de l’équipe.`, [0, 1], [
      scout(a), 'Reculez après la première info. Gardez un joueur par site jusqu’à la confirmation du spike.', block(a)
    ]),
    make('Duels à deux', 'Angles croisés', `Joue deux angles depuis le site A et oblige l’adversaire à gérer deux joueurs au premier contact.`, [0, 2], [
      `Place un joueur vers ${map.a} et un autre en appui sur le site A. Fixez le signal avant le début de la manche.`,
      hold(b), 'Engagez ensemble au signal et repliez-vous si l’adversaire coupe un angle.'
    ]),
    make('Temporisation', 'Conservation', `Garde tes utilitaires pour ralentir l’entrée et gagne du temps pour les rotations.`, [1, 2], [
      `Joue derrière la première ligne vers ${b} et annonce le nombre de joueurs repérés.`,
      block(b), 'Garde une réponse pour la deuxième vague et évite les duels isolés.'
    ])
  ];

  return [
    make('Exécution groupée sur A', 'Exécution', `Prends le site A depuis ${a} avec un déclenchement commun.`, [0, 1], [
      scout(a), block(map.a), lead(a)
    ]),
    make(`Pression lente sur ${second}`, 'Jeu lent', `Montre de la présence vers ${b}, attends les utilitaires adverses, puis engage ensemble.`, [2, 1], [
      scout(b), block(map.b), `${lead(b)} Une fois le site pris, placez le spike pour rester groupés après la pose.`
    ]),
    make(`Site ${second} en tenaille`, 'Split', `Répartis les joueurs entre ${b} et ${map.b} si les deux accès sont praticables.`, [1, 2], [
      `Le premier groupe fixe ${b}, l’autre cherche un passage sécurisé vers ${map.b}.`,
      scout(map.b), 'Annoncez quand les deux groupes sont prêts, puis avancez au même signal.'
    ]),
    make('Leurre sur A, rotation', 'Rotation', `Montre deux joueurs vers ${a} et garde le spike disponible pour le site ${second}.`, [0, 2], [
      `Fais du bruit vers ${a} et garde le spike à couvert avec le groupe principal.`,
      scout(b), `Si la défense tourne vers A, rejoignez ${b} ensemble. Si ${second} est tenu, regroupez-vous avant de choisir le site.`
    ]),
    make('Attendre le premier duel', 'Default', 'Répartis les joueurs pour repérer les avancées adverses, puis regroupe l’équipe côté libre.', [0, 1, 2], [
      scout(mid), `Place des binômes près de ${a} et ${b}, à distance de reprise de duel.`,
      'Au premier avantage, regroupez-vous et annoncez le site. Gardez un joueur pour surveiller le retour adverse.'
    ])
  ];
}

function strategyFor(config, history, offset) {
  const match = getMatch(config, history);
  const options = tacticalOptions(config, match.side);
  const recent = history.slice(-2);
  const pistol = match.number === 1 || match.number === 13;
  let order = match.side === 'defense' ? [0, 2, 3, 1, 4] : [0, 1, 4, 2, 3];
  if (!pistol && !match.overtime && recent.length === 2 && recent.every(round => round.result === 'loss' && round.side === match.side)) {
    order = match.side === 'defense' ? [4, 1, 3, 0, 2] : [1, 4, 0, 2, 3];
  } else if (!pistol && !match.overtime && recent.at(-1)?.result === 'loss' && recent.at(-1).side === match.side) {
    order = match.side === 'defense' ? [2, 1, 4, 3, 0] : [1, 2, 4, 3, 0];
  } else if (!pistol) {
    const shift = (match.number - 1) % order.length;
    order = order.slice(shift).concat(order.slice(0, shift));
  }
  return { ...options[order[offset % order.length]], pistol };
}
