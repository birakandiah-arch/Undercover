
const WORD_BANK = {
  "Classique": [
    ["Chat", "Tigre"], ["Plage", "Désert"], ["Pizza", "Quiche"], ["Neige", "Glace"],
    ["Train", "Métro"], ["Café", "Chocolat"], ["Banane", "Mangue"], ["Forêt", "Jungle"],
    ["Docteur", "Infirmier"], ["Voiture", "Moto"], ["Bateau", "Sous-marin"], ["Montagne", "Volcan"],
    ["Téléphone", "Radio"], ["Lapin", "Hamster"], ["Livre", "Magazine"], ["Piano", "Guitare"],
    ["Dentiste", "Orthodontiste"], ["Parfum", "Déodorant"], ["Soleil", "Lune"], ["Hôtel", "Auberge"]
  ],
  "Pop culture": [
    ["Naruto", "Sasuke"], ["Goku", "Vegeta"], ["Luffy", "Zoro"], ["Gojo", "Sukuna"],
    ["Jedi", "Sith"], ["Marvel", "DC"], ["Pokémon", "Digimon"], ["Shrek", "L'Âne"],
    ["Hogwarts", "Poudlard"], ["Minecraft", "Roblox"], ["TikTok", "Twitch"], ["Batman", "Joker"],
    ["Akatsuki", "Espada"], ["Titan", "Géant"], ["Kamehameha", "Rasengan"], ["One Piece", "Bleach"],
    ["Sayan", "Namek"], ["Studio Ghibli", "Pixar"], ["Eren", "Levi"], ["Hentai", "Ecchi"]
  ],
  "Trash internet": [
    ["Boloss", "Clown"], ["Cringe", "Gênant"], ["Banger", "Masterclass"], ["Ratio", "Thread"],
    ["Sigma", "Alpha"], ["Charo", "Fonceur"], ["DM", "VU"], ["Guez", "Dégueu"],
    ["Sheesh", "Wesh"], ["Canne à pêche", "Charo"], ["Pookie", "Mascotte"], ["Goat", "Boss final"],
    ["Miskine", "Fragile"], ["Tarpin", "De ouf"], ["BZ", "BZH"], ["Zinzin", "Fêlé"],
    ["Mito", "Mytho"], ["Flex", "Flamber"], ["Sale", "Cramé"], ["Remballe", "Ferme-la"]
  ]
};

const state = {
  players: ["Joueur 1", "Joueur 2", "Joueur 3", "Joueur 4"],
  settings: {
    category: "Classique",
    undercoverCount: 1,
    mrWhite: false
  },
  game: null,
  revealOpen: false,
  showRoles: false
};

const app = document.getElementById("app");
const phaseBadge = document.getElementById("phaseBadge");
const resetBtn = document.getElementById("resetBtn");

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
function roleMeta(role) {
  if (role === "civil") {
    return { label: "🛡️ Civil", className: "role-civil" };
  }
  if (role === "undercover") {
    return { label: "🕵️ Undercover", className: "role-undercover" };
  }
  return { label: "✨ Mr. White", className: "role-mrwhite" };
}
function getRevealContent(player) {
  if (player.role === "mrwhite") {
    return {
      icon: "🫥",
      kicker: "secret",
      title: "Aucun mot",
      help: "Écoute les autres, improvise un indice crédible et tiens jusqu'au vote."
    };
  }
  return {
    icon: "🔒",
    kicker: "mot secret",
    title: escapeHtml(player.word),
    help: "Mémorise-le. Referme ensuite la carte et donne un indice discret pendant la manche."
  };
}
function getCleanPlayers() {
  return state.players.map((p) => p.trim()).filter(Boolean);
}
function allowedUndercoverCount() {
  const cleanCount = getCleanPlayers().length;
  return Math.max(1, cleanCount - 1 - (state.settings.mrWhite ? 1 : 0));
}
function buildGame() {
  const cleanPlayers = getCleanPlayers().map((name, index) => ({ id: `${index}-${name}-${Date.now()}`, name }));
  if (cleanPlayers.length < 3) return null;

  const pool = WORD_BANK[state.settings.category] || WORD_BANK["Classique"];
  const [civilWord, undercoverWord] = randomItem(pool);

  const roles = new Array(cleanPlayers.length).fill("civil");
  const undercoverCount = Math.min(Math.max(1, Number(state.settings.undercoverCount) || 1), allowedUndercoverCount());

  for (let i = 0; i < undercoverCount; i += 1) roles[i] = "undercover";
  if (state.settings.mrWhite && cleanPlayers.length >= 4) roles[roles.length - 1] = "mrwhite";

  const mixedRoles = shuffle(roles);
  const players = cleanPlayers.map((player, index) => {
    const role = mixedRoles[index];
    return {
      ...player,
      role,
      word: role === "civil" ? civilWord : role === "undercover" ? undercoverWord : "—",
      eliminated: false,
      revealed: false
    };
  });

  return {
    category: state.settings.category,
    words: { civilWord, undercoverWord },
    players,
    currentRevealIndex: 0,
    phase: "reveal"
  };
}

function updateTopbar() {
  const phase = state.game?.phase || "setup";
  phaseBadge.textContent =
    phase === "setup" ? "Préparation" :
    phase === "reveal" ? "Distribution secrète" :
    "Partie en cours";
  resetBtn.classList.toggle("hidden", !state.game);
}

function render() {
  updateTopbar();
  if (!state.game) {
    renderSetup();
    return;
  }
  if (state.game.phase === "reveal") {
    renderReveal();
    return;
  }
  renderPlay();
}

function renderSetup() {
  app.innerHTML = document.getElementById("setupTemplate").innerHTML;

  const playersList = document.getElementById("playersList");
  const categoryButtons = document.getElementById("categoryButtons");
  const undercoverInput = document.getElementById("undercoverCount");
  const undercoverHint = document.getElementById("undercoverHint");
  const mrWhiteToggle = document.getElementById("mrWhiteToggle");
  const startGameBtn = document.getElementById("startGameBtn");

  function renderPlayers() {
    playersList.innerHTML = "";
    state.players.forEach((player, index) => {
      const row = document.createElement("div");
      row.className = "player-row";
      row.innerHTML = `
        <div class="player-index">#${index + 1}</div>
        <input class="input" type="text" value="${escapeHtml(player)}" placeholder="Joueur ${index + 1}" />
        ${state.players.length > 3 ? '<button class="btn btn-secondary" type="button">−</button>' : '<div></div>'}
      `;

      const input = row.querySelector("input");
      input.addEventListener("input", (e) => {
        state.players[index] = e.target.value;
        refreshHints();
      });

      const removeBtn = row.querySelector("button");
      if (removeBtn) {
        removeBtn.addEventListener("click", () => {
          state.players.splice(index, 1);
          renderPlayers();
          refreshHints();
        });
      }

      playersList.appendChild(row);
    });
  }

  function refreshHints() {
    const cleanCount = getCleanPlayers().length;
    const maxUnder = allowedUndercoverCount();
    undercoverInput.max = String(maxUnder);
    if (Number(undercoverInput.value) > maxUnder) {
      undercoverInput.value = String(maxUnder);
    }
    state.settings.undercoverCount = Math.max(1, Number(undercoverInput.value) || 1);
    undercoverHint.textContent = `Tu peux monter jusqu'à ${maxUnder} undercover${maxUnder > 1 ? "s" : ""}.`;
    startGameBtn.disabled = cleanCount < 3;
  }

  Object.keys(WORD_BANK).forEach((category) => {
    const btn = document.createElement("button");
    btn.className = `btn btn-chip ${state.settings.category === category ? "active" : ""}`;
    btn.type = "button";
    btn.textContent = category;
    btn.addEventListener("click", () => {
      state.settings.category = category;
      render();
    });
    categoryButtons.appendChild(btn);
  });

  document.getElementById("addPlayerBtn").addEventListener("click", () => {
    state.players.push(`Joueur ${state.players.length + 1}`);
    renderPlayers();
    refreshHints();
  });

  document.getElementById("shufflePlayersBtn").addEventListener("click", () => {
    state.players = shuffle(state.players);
    renderPlayers();
    refreshHints();
  });

  undercoverInput.value = String(state.settings.undercoverCount);
  undercoverInput.addEventListener("input", () => {
    state.settings.undercoverCount = Math.max(1, Number(undercoverInput.value) || 1);
    refreshHints();
  });

  mrWhiteToggle.checked = state.settings.mrWhite;
  mrWhiteToggle.addEventListener("change", () => {
    state.settings.mrWhite = mrWhiteToggle.checked;
    refreshHints();
  });

  startGameBtn.addEventListener("click", () => {
    const game = buildGame();
    if (!game) return;
    state.game = game;
    state.revealOpen = false;
    state.showRoles = false;
    render();
  });

  renderPlayers();
  refreshHints();
}

function renderReveal() {
  app.innerHTML = document.getElementById("revealTemplate").innerHTML;

  const player = state.game.players[state.game.currentRevealIndex];
  const revealContent = getRevealContent(player);
  const progress = Math.round((state.game.currentRevealIndex / state.game.players.length) * 100);

  document.getElementById("revealPlayerName").textContent = player.name;
  document.getElementById("focusPlayerName").textContent = player.name;
  document.getElementById("progressText").textContent = `${state.game.currentRevealIndex}/${state.game.players.length}`;
  document.getElementById("progressFill").style.width = `${progress}%`;

  const roleClosed = document.getElementById("roleClosed");
  const roleOpened = document.getElementById("roleOpened");
  const toggleRevealBtn = document.getElementById("toggleRevealBtn");
  const nextRevealBtn = document.getElementById("nextRevealBtn");

  function syncRevealView() {
    roleClosed.classList.toggle("hidden", state.revealOpen);
    roleOpened.classList.toggle("hidden", !state.revealOpen);
    toggleRevealBtn.textContent = state.revealOpen ? "Cacher" : "Voir ma carte";
  }

  document.getElementById("revealIcon").textContent = revealContent.icon;
  document.getElementById("revealKicker").textContent = revealContent.kicker;
  document.getElementById("roleWord").innerHTML = revealContent.title;
  document.getElementById("roleDescription").textContent = revealContent.help;

  toggleRevealBtn.addEventListener("click", () => {
    state.revealOpen = !state.revealOpen;
    syncRevealView();
  });

  nextRevealBtn.textContent =
    state.game.currentRevealIndex >= state.game.players.length - 1
      ? "Commencer la partie"
      : "J'ai vu, joueur suivant";

  nextRevealBtn.addEventListener("click", () => {
    player.revealed = true;
    state.revealOpen = false;

    if (state.game.currentRevealIndex >= state.game.players.length - 1) {
      state.game.phase = "play";
    } else {
      state.game.currentRevealIndex += 1;
    }

    render();
  });

  syncRevealView();
}

function renderPlay() {
  app.innerHTML = document.getElementById("playTemplate").innerHTML;

  const alivePlayersEl = document.getElementById("alivePlayers");
  const deadPlayersEl = document.getElementById("deadPlayers");
  const rolesRevealCard = document.getElementById("rolesRevealCard");
  const rolesList = document.getElementById("rolesList");

  const alive = state.game.players.filter((p) => !p.eliminated);
  const dead = state.game.players.filter((p) => p.eliminated);
  const aliveCivil = alive.filter((p) => p.role === "civil").length;
  const aliveUnder = alive.filter((p) => p.role === "undercover").length;
  const aliveWhite = alive.filter((p) => p.role === "mrwhite").length;

  document.getElementById("aliveCount").textContent = String(alive.length);
  document.getElementById("deadCount").textContent = String(dead.length);
  document.getElementById("aliveCivil").textContent = String(aliveCivil);
  document.getElementById("aliveUnder").textContent = String(aliveUnder);
  document.getElementById("aliveWhite").textContent = String(aliveWhite);
  document.getElementById("gameCategory").textContent = state.game.category;
  document.getElementById("playersTotal").textContent = String(state.game.players.length);

  let verdictTitle = "La partie continue";
  let verdictText = "Faites un autre tour d'indices, laissez monter la pression puis votez.";
  if (aliveUnder === 0 && aliveWhite === 0) {
    verdictTitle = "Victoire des civils";
    verdictText = "Tous les rôles cachés ont sauté. Bien joué.";
  } else if (aliveUnder >= aliveCivil || aliveWhite > 0) {
    verdictTitle = "Avantage imposteurs";
    verdictText = "Leur présence pèse encore très fort sur la table.";
  }

  document.getElementById("verdictTitle").textContent = verdictTitle;
  document.getElementById("verdictText").textContent = verdictText;

  function createPlayerCard(player, deadCard = false) {
    const btn = document.createElement("button");
    btn.className = `player-card ${deadCard ? "dead" : ""}`;
    btn.type = "button";
    btn.innerHTML = `
      <h3>${escapeHtml(player.name)}</h3>
      <p>${deadCard ? "Éliminé — touche pour remettre en jeu" : "En jeu — touche pour éliminer"}</p>
    `;
    btn.addEventListener("click", () => {
      player.eliminated = !player.eliminated;
      render();
    });
    return btn;
  }

  alive.forEach((player) => alivePlayersEl.appendChild(createPlayerCard(player, false)));
  if (dead.length === 0) {
    const empty = document.createElement("div");
    empty.className = "player-card";
    empty.innerHTML = `<h3>Aucun éliminé</h3><p>Personne n'est encore sorti de la game.</p>`;
    deadPlayersEl.appendChild(empty);
  } else {
    dead.forEach((player) => deadPlayersEl.appendChild(createPlayerCard(player, true)));
  }

  document.getElementById("toggleRolesBtn").addEventListener("click", () => {
    state.showRoles = !state.showRoles;
    render();
  });

  if (state.showRoles) {
    rolesRevealCard.classList.remove("hidden");
    document.getElementById("civilWordLabel").textContent = state.game.words.civilWord;
    document.getElementById("underWordLabel").textContent = state.game.words.undercoverWord;

    state.game.players.forEach((player) => {
      const role = roleMeta(player.role);
      const card = document.createElement("div");
      card.className = "role-player-card";
      card.innerHTML = `
        <div class="role-meta-line">
          <div>
            <h3>${escapeHtml(player.name)}</h3>
            <p>${player.eliminated ? "Éliminé" : "Toujours en jeu"}</p>
          </div>
          <span class="role-badge ${role.className}">${role.label}</span>
        </div>
        <div class="role-word-small">${escapeHtml(player.role === "mrwhite" ? "Aucun mot" : player.word)}</div>
      `;
      rolesList.appendChild(card);
    });
  }
}

resetBtn.addEventListener("click", () => {
  state.game = null;
  state.revealOpen = false;
  state.showRoles = false;
  render();
});

render();
