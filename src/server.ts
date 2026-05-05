import type * as Party from "partykit/server";

type Phase = "lobby" | "startRolls" | "playing" | "ended";
type TurnPhase = "roll" | "move" | "action";

type LobbyPlayer = {
  connectionId: string;
  name: string;
  colorIdx: number;
};

type Item =
  | { type: "magic"; name: string; attack: number }
  | { type: "life"; name: string; amount: number }
  | { type: "weapon"; name: string; attack: number }
  | { type: "shield"; name: string; defense: number }
  | { type: "curse"; name: string }
  | { type: "stripper"; name: string }
  | { type: "zapall"; name: string; damage: number }
  | { type: "gogyal"; name: string; damage: number }
  | { type: "freeze"; name: string };

type Player = {
  id: number;
  connectionId: string;
  name: string;
  startPoint: number;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  active: boolean;
  firstTurn: boolean;
  frozenTurns: number;
  equippedWeapon: Extract<Item, { type: "weapon" }> | null;
  equippedShield: Extract<Item, { type: "shield" }> | null;
  magics: Extract<Item, { type: "magic" }>[];
};

type CombatResult = {
  attackerId: number;
  defenderId: number;
  aRoll: number;
  dRoll: number;
  aDmg: number;
  dDmg: number;
  dmg: number;
  result: "attacker" | "defender" | "tie";
};

type PendingItemEffect =
  | { type: "stripper"; playerId: number }
  | { type: "gogyal"; playerId: number; damage: number }
  | { type: "freeze"; playerId: number };

type GameState = {
  phase: Phase;
  startRollPlayers: LobbyPlayer[];
  startRolls: Record<number, number>;
  pendingRollIdx: number;
  players: Player[];
  grid: number[][];
  startPositions: [number, number][];
  openedTreasures: Record<string, true>;
  currentIdx: number;
  turnPhase: TurnPhase;
  dieRoll: number | null;
  movesLeft: number;
  log: string[];
  pendingCombatOpponentId: number | null;
  pendingRunAway: { defenderId: number } | null;
  pendingTreasure: { item: Item; isStartPoint: boolean } | null;
  pendingItemEffect: PendingItemEffect | null;
  lastCombat: CombatResult | null;
  winner: string | null;
};

type ClientAction =
  | { type: "JOIN_LOBBY"; name?: string }
  | { type: "START_ROLLS" }
  | { type: "DO_START_ROLL" }
  | { type: "BEGIN_GAME" }
  | { type: "ROLL_DIE" }
  | { type: "MOVE_TO"; row: number; col: number }
  | { type: "END_TURN" }
  | { type: "FIGHT"; defenderId: number }
  | { type: "IGNORE_COMBAT" }
  | { type: "DEFENDER_RUN"; defenderId: number }
  | { type: "DEFENDER_STAND" }
  | { type: "PICK_TARGET"; targetId: number }
  | { type: "USE_MAGIC"; idx: number }
  | { type: "PLAY_AGAIN" };

const START_POSITIONS: [number, number][] = [
  [1, 1],
  [1, 14],
  [14, 14],
  [14, 1],
  [7, 1],
  [7, 14],
];

const BASE_GRID: number[][] = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 1, 1, 2, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 0],
  [0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0],
  [0, 1, 0, 1, 1, 1, 1, 2, 0, 1, 1, 1, 1, 0, 1, 0],
  [0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0],
  [0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0],
  [0, 0, 0, 1, 0, 1, 0, 0, 2, 1, 0, 0, 0, 1, 0, 0],
  [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
  [0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
  [0, 1, 1, 2, 0, 1, 1, 1, 1, 1, 0, 1, 2, 1, 1, 0],
  [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0],
  [0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0],
  [0, 1, 0, 0, 0, 1, 0, 1, 2, 0, 0, 1, 0, 0, 1, 0],
  [0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0],
  [0, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
];

const TREASURES: Item[] = [
  { type: "weapon", name: "Rusty Sword", attack: 20 },
  { type: "weapon", name: "Battle Axe", attack: 35 },
  { type: "weapon", name: "Dragon Spear", attack: 50 },
  { type: "shield", name: "Wooden Shield", defense: 10 },
  { type: "shield", name: "Tower Shield", defense: 25 },
  { type: "magic", name: "Fire Bolt", attack: 45 },
  { type: "magic", name: "Lightning Rune", attack: 65 },
  { type: "life", name: "Healing Potion", amount: 60 },
  { type: "life", name: "Greater Elixir", amount: 100 },
  { type: "curse", name: "Cursed Idol" },
  { type: "stripper", name: "Stripper Genie" },
  { type: "zapall", name: "Ancient Nova", damage: 35 },
  { type: "gogyal", name: "Gogyal Hex", damage: 75 },
  { type: "freeze", name: "Ice Prison" },
];

export default class Server implements Party.Server {
  state: GameState = freshState();

  constructor(readonly room: Party.Room) {}

  onConnect(conn: Party.Connection) {
    conn.send(JSON.stringify({ type: "yourId", connectionId: conn.id }));
    this.sendState(conn);
  }

  onClose(conn: Party.Connection) {
    if (this.state.phase === "lobby") {
      this.state.startRollPlayers = this.state.startRollPlayers.filter(
        (p) => p.connectionId !== conn.id,
      );
    } else {
      const player = this.state.players.find((p) => p.connectionId === conn.id);
      if (player) {
        player.active = false;
        this.addLog(`${player.name} disconnected.`);
        this.checkWinner();
      }
    }
    this.broadcastState();
  }

  onMessage(message: string, conn: Party.Connection) {
    let action: ClientAction;
    try {
      action = JSON.parse(message) as ClientAction;
    } catch {
      return;
    }

    switch (action.type) {
      case "JOIN_LOBBY":
        this.joinLobby(conn, action.name);
        break;
      case "START_ROLLS":
        this.startRolls(conn);
        break;
      case "DO_START_ROLL":
        this.doStartRoll(conn);
        break;
      case "BEGIN_GAME":
        this.beginGameFromStartRolls(conn);
        break;
      case "ROLL_DIE":
        this.rollDie(conn);
        break;
      case "MOVE_TO":
        this.moveTo(conn, action.row, action.col);
        break;
      case "END_TURN":
        this.endTurn(conn);
        break;
      case "FIGHT":
        this.fight(conn, action.defenderId);
        break;
      case "IGNORE_COMBAT":
        this.ignoreCombat(conn);
        break;
      case "DEFENDER_RUN":
        this.defenderRun(conn, action.defenderId);
        break;
      case "DEFENDER_STAND":
        this.defenderStand(conn);
        break;
      case "PICK_TARGET":
        this.pickTarget(conn, action.targetId);
        break;
      case "USE_MAGIC":
        this.useMagic(conn, action.idx);
        break;
      case "PLAY_AGAIN":
        this.state = freshState();
        break;
    }

    this.broadcastState();
  }

  joinLobby(conn: Party.Connection, rawName = "Adventurer") {
    if (this.state.phase !== "lobby") return;
    const existing = this.state.startRollPlayers.find((p) => p.connectionId === conn.id);
    const name = sanitizeName(rawName);
    if (existing) {
      existing.name = name;
      return;
    }
    if (this.state.startRollPlayers.length >= 4) return;

    const used = new Set(this.state.startRollPlayers.map((p) => p.colorIdx));
    const colorIdx = [0, 1, 2, 3, 4, 5].find((idx) => !used.has(idx)) ?? 0;
    this.state.startRollPlayers.push({ connectionId: conn.id, name, colorIdx });
    this.addLog(`${name} joined the room.`);
  }

  startRolls(conn: Party.Connection) {
    if (this.state.phase !== "lobby") return;
    if (this.state.startRollPlayers.length < 2) return;
    if (this.state.startRollPlayers[0]?.connectionId !== conn.id) return;
    this.state.phase = "startRolls";
    this.state.pendingRollIdx = 0;
    this.state.startRolls = {};
    this.addLog("The start point rolls begin.");
  }

  doStartRoll(conn: Party.Connection) {
    if (this.state.phase !== "startRolls") return;
    const pending = this.state.startRollPlayers[this.state.pendingRollIdx];
    if (!pending || pending.connectionId !== conn.id) return;

    const taken = new Set(Object.values(this.state.startRolls));
    const available = [1, 2, 3, 4, 5, 6].filter((n) => !taken.has(n));
    const roll = available[Math.floor(Math.random() * available.length)];
    this.state.startRolls[pending.colorIdx] = roll;
    this.addLog(`${pending.name} claimed Start Point ${roll}.`);
    this.state.pendingRollIdx += 1;

    if (this.state.pendingRollIdx >= this.state.startRollPlayers.length) {
      const first = this.firstStartRollPlayer();
      this.addLog(`Start rolls complete. ${first?.name ?? "The lowest start point"} goes first.`);
    }
  }

  beginGameFromStartRolls(conn: Party.Connection) {
    if (this.state.phase !== "startRolls") return;
    if (this.state.pendingRollIdx < this.state.startRollPlayers.length) return;
    const isHost = this.state.startRollPlayers[0]?.connectionId === conn.id;
    const isFirst = this.firstStartRollPlayer()?.connectionId === conn.id;
    if (!isHost && !isFirst) return;
    this.beginGame();
  }

  beginGame() {
    const players = this.state.startRollPlayers
      .map((lp) => {
        const startPoint = this.state.startRolls[lp.colorIdx];
        const [row, col] = START_POSITIONS[startPoint - 1];
        return {
          id: lp.colorIdx,
          connectionId: lp.connectionId,
          name: lp.name,
          startPoint,
          row,
          col,
          hp: 300,
          maxHp: 300,
          active: true,
          firstTurn: true,
          frozenTurns: 0,
          equippedWeapon: null,
          equippedShield: null,
          magics: [],
        } satisfies Player;
      })
      .sort((a, b) => a.startPoint - b.startPoint);

    this.state.phase = "playing";
    this.state.players = players;
    this.state.currentIdx = 0;
    this.state.turnPhase = "roll";
    this.state.dieRoll = null;
    this.state.movesLeft = 0;
    this.addLog(`${players[0]?.name}'s turn begins.`);
  }

  rollDie(conn: Party.Connection) {
    if (!this.isCurrentConnection(conn) || this.state.turnPhase !== "roll") return;
    const player = this.currentPlayer();
    if (!player) return;

    if (player.frozenTurns > 0) {
      player.frozenTurns -= 1;
      this.addLog(`${player.name} is frozen and loses a turn.`);
      this.advanceTurn();
      return;
    }

    const roll = d6();
    this.state.dieRoll = roll;
    this.state.movesLeft = roll;
    this.state.turnPhase = "move";
    this.clearPrompts();
    this.addLog(`${player.name} rolled ${roll}.`);
  }

  moveTo(conn: Party.Connection, row: number, col: number) {
    if (!this.isCurrentConnection(conn) || this.state.turnPhase !== "move") return;
    const player = this.currentPlayer();
    if (!player || !isWalkable(this.state.grid, row, col)) return;

    const reachable = reachableCells(this.state.grid, player.row, player.col, this.state.movesLeft);
    if (!reachable.some(([r, c]) => r === row && c === col)) return;

    player.row = row;
    player.col = col;
    player.firstTurn = false;
    this.state.movesLeft = 0;
    this.state.turnPhase = "action";
    this.clearPrompts();
    this.addLog(`${player.name} moved.`);

    const opponent = this.state.players.find(
      (p) => p.id !== player.id && p.active && p.hp > 0 && p.row === row && p.col === col,
    );
    if (opponent) {
      this.state.pendingCombatOpponentId = opponent.id;
      return;
    }

    this.maybeOpenTreasure(player, false);
    this.checkWinner();
  }

  endTurn(conn: Party.Connection) {
    if (!this.isCurrentConnection(conn)) return;
    const player = this.currentPlayer();
    if (!player) return;

    if (this.state.turnPhase === "move" && player.firstTurn) {
      player.firstTurn = false;
      this.maybeOpenTreasure(player, true);
      this.state.turnPhase = "action";
      return;
    }

    if (this.state.pendingCombatOpponentId !== null || this.state.pendingItemEffect) return;
    this.addLog(`${player.name} ends their turn.`);
    this.advanceTurn();
  }

  fight(conn: Party.Connection, defenderId: number) {
    if (!this.isCurrentConnection(conn)) return;
    const attacker = this.currentPlayer();
    const defender = this.state.players.find((p) => p.id === defenderId);
    if (!attacker || !defender || this.state.pendingCombatOpponentId !== defenderId) return;

    const aRoll = d6();
    const dRoll = d6();
    const aDmg = damageFor(attacker, aRoll, defender);
    const dDmg = damageFor(defender, dRoll, attacker);
    let result: CombatResult["result"] = "defender";
    let dmg = 0;

    if (aRoll > dRoll) {
      defender.hp = Math.max(0, defender.hp - aDmg);
      result = "attacker";
      dmg = aDmg;
      this.addLog(`${attacker.name} hit ${defender.name} for ${aDmg}P.`);
    } else if (aRoll === dRoll) {
      attacker.hp = Math.max(0, attacker.hp - dDmg);
      defender.hp = Math.max(0, defender.hp - aDmg);
      result = "tie";
      dmg = aDmg + dDmg;
      this.addLog(`${attacker.name} and ${defender.name} traded blows.`);
    } else {
      this.state.pendingRunAway = { defenderId };
      this.addLog(`${defender.name} won the combat roll.`);
    }

    this.state.lastCombat = { attackerId: attacker.id, defenderId, aRoll, dRoll, aDmg, dDmg, dmg, result };
    this.state.pendingCombatOpponentId = null;
    markDead(this.state.players);
    this.checkWinner();
  }

  ignoreCombat(conn: Party.Connection) {
    if (!this.isCurrentConnection(conn)) return;
    this.state.pendingCombatOpponentId = null;
    this.addLog(`${this.currentPlayer()?.name} avoided combat.`);
  }

  defenderRun(conn: Party.Connection, defenderId: number) {
    const defender = this.state.players.find((p) => p.id === defenderId);
    if (!defender || defender.connectionId !== conn.id) return;
    if (this.state.pendingRunAway?.defenderId !== defenderId) return;

    const cells = reachableCells(this.state.grid, defender.row, defender.col, d6()).filter(
      ([row, col]) => !this.state.players.some((p) => p.active && p.hp > 0 && p.id !== defender.id && p.row === row && p.col === col),
    );
    const destination = cells[Math.floor(Math.random() * cells.length)];
    if (destination) {
      [defender.row, defender.col] = destination;
      this.addLog(`${defender.name} ran away.`);
    }
    this.state.pendingRunAway = null;
  }

  defenderStand(conn: Party.Connection) {
    const pending = this.state.pendingRunAway;
    if (!pending) return;
    const defender = this.state.players.find((p) => p.id === pending.defenderId);
    if (defender?.connectionId !== conn.id) return;
    this.state.pendingRunAway = null;
    this.addLog(`${defender.name} stood their ground.`);
  }

  pickTarget(conn: Party.Connection, targetId: number) {
    if (!this.isCurrentConnection(conn) || !this.state.pendingItemEffect) return;
    const actor = this.currentPlayer();
    const target = this.state.players.find((p) => p.id === targetId && p.active && p.hp > 0);
    if (!actor || !target || actor.id === target.id) return;

    const effect = this.state.pendingItemEffect;
    if (effect.type === "stripper") {
      if (target.equippedWeapon && isBetterWeapon(target.equippedWeapon, actor.equippedWeapon)) {
        actor.equippedWeapon = target.equippedWeapon;
      }
      if (target.equippedShield && isBetterShield(target.equippedShield, actor.equippedShield)) {
        actor.equippedShield = target.equippedShield;
      }
      target.equippedWeapon = null;
      target.equippedShield = null;
      this.addLog(`${actor.name} stole ${target.name}'s gear.`);
    } else if (effect.type === "gogyal") {
      target.hp = Math.max(0, target.hp - effect.damage);
      this.addLog(`${actor.name} hexed ${target.name} for ${effect.damage}P.`);
    } else {
      target.frozenTurns += 3;
      this.addLog(`${actor.name} froze ${target.name}.`);
    }

    this.state.pendingItemEffect = null;
    this.state.pendingTreasure = null;
    markDead(this.state.players);
    this.checkWinner();
  }

  useMagic(conn: Party.Connection, idx: number) {
    if (!this.isCurrentConnection(conn) || this.state.turnPhase !== "action") return;
    const caster = this.currentPlayer();
    if (!caster) return;
    const [magic] = caster.magics.splice(idx, 1);
    if (!magic) return;

    const targets = this.state.players.filter(
      (p) => p.id !== caster.id && p.active && p.hp > 0 && hasLineOfSight(this.state.grid, caster, p),
    );
    for (const target of targets) target.hp = Math.max(0, target.hp - magic.attack);
    this.addLog(`${caster.name} cast ${magic.name} on ${targets.length} target${targets.length === 1 ? "" : "s"}.`);
    markDead(this.state.players);
    this.checkWinner();
  }

  maybeOpenTreasure(player: Player, isStartPoint: boolean) {
    const key = `${player.row},${player.col}`;
    const isChest = this.state.grid[player.row]?.[player.col] === 2;
    if (!isStartPoint && (!isChest || this.state.openedTreasures[key])) return;
    if (!isStartPoint) this.state.openedTreasures[key] = true;

    const item = randomItem();
    this.state.pendingTreasure = { item, isStartPoint };
    this.applyItem(player, item);
  }

  applyItem(player: Player, item: Item) {
    switch (item.type) {
      case "weapon":
        if (isBetterWeapon(item, player.equippedWeapon)) player.equippedWeapon = item;
        break;
      case "shield":
        if (isBetterShield(item, player.equippedShield)) player.equippedShield = item;
        break;
      case "magic":
        player.magics.push(item);
        break;
      case "life":
        player.hp = Math.min(player.maxHp, player.hp + item.amount);
        break;
      case "curse":
        player.equippedWeapon = null;
        player.equippedShield = null;
        break;
      case "zapall":
        for (const target of this.state.players) {
          if (target.id !== player.id && target.active && target.hp > 0) {
            target.hp = Math.max(0, target.hp - item.damage);
          }
        }
        markDead(this.state.players);
        break;
      case "stripper":
        this.state.pendingItemEffect = { type: "stripper", playerId: player.id };
        break;
      case "gogyal":
        this.state.pendingItemEffect = { type: "gogyal", playerId: player.id, damage: item.damage };
        break;
      case "freeze":
        this.state.pendingItemEffect = { type: "freeze", playerId: player.id };
        break;
    }
    this.addLog(`${player.name} found ${item.name}.`);
  }

  advanceTurn() {
    this.clearPrompts();
    this.state.dieRoll = null;
    this.state.movesLeft = 0;
    this.state.turnPhase = "roll";

    for (let i = 0; i < this.state.players.length; i += 1) {
      this.state.currentIdx = (this.state.currentIdx + 1) % this.state.players.length;
      const player = this.currentPlayer();
      if (player?.active && player.hp > 0) {
        this.addLog(`${player.name}'s turn begins.`);
        return;
      }
    }
  }

  clearPrompts() {
    this.state.pendingCombatOpponentId = null;
    this.state.pendingRunAway = null;
    this.state.pendingTreasure = null;
    this.state.pendingItemEffect = null;
    this.state.lastCombat = null;
  }

  checkWinner() {
    const alive = this.state.players.filter((p) => p.active && p.hp > 0);
    if (this.state.phase === "playing" && alive.length === 1) {
      this.state.phase = "ended";
      this.state.winner = alive[0].name;
      this.addLog(`${alive[0].name} wins!`);
    }
  }

  currentPlayer() {
    return this.state.players[this.state.currentIdx] ?? null;
  }

  firstStartRollPlayer() {
    return [...this.state.startRollPlayers]
      .filter((player) => this.state.startRolls[player.colorIdx] !== undefined)
      .sort((a, b) => this.state.startRolls[a.colorIdx] - this.state.startRolls[b.colorIdx])[0];
  }

  isCurrentConnection(conn: Party.Connection) {
    return this.currentPlayer()?.connectionId === conn.id;
  }

  addLog(message: string) {
    this.state.log.push(message);
    this.state.log = this.state.log.slice(-30);
  }

  sendState(conn: Party.Connection) {
    conn.send(JSON.stringify({ type: "state", state: this.state }));
  }

  broadcastState() {
    this.room.broadcast(JSON.stringify({ type: "state", state: this.state }));
  }
}

function freshState(): GameState {
  return {
    phase: "lobby",
    startRollPlayers: [],
    startRolls: {},
    pendingRollIdx: 0,
    players: [],
    grid: BASE_GRID.map((row) => [...row]),
    startPositions: START_POSITIONS,
    openedTreasures: {},
    currentIdx: 0,
    turnPhase: "roll",
    dieRoll: null,
    movesLeft: 0,
    log: ["Welcome to the dungeon..."],
    pendingCombatOpponentId: null,
    pendingRunAway: null,
    pendingTreasure: null,
    pendingItemEffect: null,
    lastCombat: null,
    winner: null,
  };
}

function sanitizeName(name: string) {
  return name.trim().slice(0, 20).replace(/[<>]/g, "") || "Adventurer";
}

function d6() {
  return Math.floor(Math.random() * 6) + 1;
}

function randomItem() {
  return TREASURES[Math.floor(Math.random() * TREASURES.length)];
}

function isWalkable(grid: number[][], row: number, col: number) {
  return row >= 0 && row < 16 && col >= 0 && col < 16 && grid[row][col] !== 0;
}

function reachableCells(grid: number[][], startR: number, startC: number, moves: number) {
  const visited = new Set<string>([`${startR},${startC}`]);
  const reachable: [number, number][] = [];
  const queue: [number, number, number][] = [[startR, startC, 0]];
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  while (queue.length) {
    const [row, col, dist] = queue.shift()!;
    if (dist > 0) reachable.push([row, col]);
    if (dist >= moves) continue;

    for (const [dr, dc] of dirs) {
      const nr = row + dr;
      const nc = col + dc;
      const key = `${nr},${nc}`;
      if (!visited.has(key) && isWalkable(grid, nr, nc)) {
        visited.add(key);
        queue.push([nr, nc, dist + 1]);
      }
    }
  }

  return reachable;
}

function damageFor(attacker: Player, roll: number, defender: Player) {
  const attack = attacker.equippedWeapon?.attack ?? 10;
  const defense = defender.equippedShield?.defense ?? 0;
  return Math.max(0, roll * attack - defense);
}

function isBetterWeapon(item: Extract<Item, { type: "weapon" }>, current: Extract<Item, { type: "weapon" }> | null) {
  return !current || item.attack > current.attack;
}

function isBetterShield(item: Extract<Item, { type: "shield" }>, current: Extract<Item, { type: "shield" }> | null) {
  return !current || item.defense > current.defense;
}

function markDead(players: Player[]) {
  for (const player of players) {
    if (player.hp <= 0) player.active = false;
  }
}

function hasLineOfSight(grid: number[][], a: Player, b: Player) {
  if (a.row !== b.row && a.col !== b.col) return false;
  const dr = Math.sign(b.row - a.row);
  const dc = Math.sign(b.col - a.col);
  let row = a.row + dr;
  let col = a.col + dc;

  while (row !== b.row || col !== b.col) {
    if (!isWalkable(grid, row, col)) return false;
    row += dr;
    col += dc;
  }

  return true;
}
