// 事務所の見取り図（オーナー 2026-11-28：カイロソフトの経営ゲームのような部屋）。
// 四隅に4つの運用部屋、真ん中に待機の部屋。職員は机に座って働き、ときどき席を立って少し歩く。
// 異動のときは、待機の部屋と運用部屋のあいだを歩いて移る。図形と絵文字の顔だけで描く。
// 見た目を良くする（オーナー 2026-11-28）：部屋の小物、机のパソコン、部屋の明るさと雨雲、窓の季節、
// ニュースへの反応、年金の額で事務所が育つ。どれも見た目だけで、点数は変えない。絵文字の小物は style.css に置く

import type { Face } from '../../core/game';
import type { Reaction, Season } from '../../data';
import { TEAMS, type Team } from '../../core/types';
import { h } from '../dom';

type WorkTeam = Exclude<Team, 'cash'>;
const ROOMS: WorkTeam[] = ['domStock', 'forStock', 'domBond', 'forBond'];
const POS: Record<WorkTeam, string> = {
  domStock: 'pos-top pos-left',
  forStock: 'pos-top pos-right',
  domBond: 'pos-bottom pos-left',
  forBond: 'pos-bottom pos-right',
};
const WALK_MS = 450;
const STROLL_EVERY_MS = 700;
const LINE_MS = 2200;

export type FloorOptions = {
  name: (team: Team) => string;
  count: (n: number) => string;
  line: (team: Team) => string;
  color: (team: Team) => string;
  faceChar: (face: Face) => string;
  plusLabel: string;
  minusLabel: string;
  onPlus: (team: WorkTeam) => void;
  onMinus: (team: WorkTeam) => void;
};

type RoomView = {
  root: HTMLElement;
  count: HTMLElement;
  seats: HTMLElement;
  pops: HTMLElement;
  plus?: HTMLButtonElement;
  minus?: HTMLButtonElement;
};

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function person(color: string): HTMLElement {
  const p = h('span', { className: 'person' }, [h('span', { className: 'face' }), h('span', { className: 'body' })]);
  p.style.setProperty('--team', color);
  return p;
}

export function createFloor(o: FloorOptions) {
  const walkers = h('div', { className: 'walkers', attrs: { 'aria-hidden': 'true' } });
  const bubble = h('div', { className: 'bubble', attrs: { role: 'status' } });
  let bubbleTimer = 0;
  const rooms = {} as Record<Team, RoomView>;

  const showLine = (team: Team) => {
    bubble.textContent = o.line(team);
    bubble.style.setProperty('--team', o.color(team));
    rooms[team].root.append(bubble);
    bubble.classList.remove('show');
    void bubble.offsetWidth;
    bubble.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => bubble.classList.remove('show'), LINE_MS);
  };

  const makeRoom = (team: Team): RoomView => {
    const count = h('span', { className: 'count' });
    const pops = h('span', { className: 'pops', attrs: { 'aria-hidden': 'true' } });
    const seats = h('div', { className: 'seats', attrs: { role: 'button', tabindex: '0' } });
    seats.addEventListener('click', () => showLine(team));
    seats.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') showLine(team);
    });
    // 部屋の小物（どれを出すかは style.css の部屋ごとの指定で決まる）
    const decor = h('span', { className: 'decor', attrs: { 'aria-hidden': 'true' } }, [
      h('span', { className: 'd d-monitor' }, [h('span', { className: 'd-arrow' })]),
      h('span', { className: 'd d-clocks' }),
      h('span', { className: 'd d-globe' }),
      h('span', { className: 'd d-shelf' }),
      h('span', { className: 'd d-plant' }),
      h('span', { className: 'd d-plant-extra' }),
    ]);
    const label = h('div', { className: 'room-label' }, [h('span', { className: 'room-name', text: o.name(team) }), count, pops]);
    const view: RoomView = { root: h('section', { className: `room room-${team}` }), count, seats, pops };
    view.root.style.setProperty('--team', o.color(team));
    if (team === 'cash') {
      view.root.className = 'room lobby room-cash';
      view.root.append(
        label,
        seats,
        h('span', { className: 'sofa', attrs: { 'aria-hidden': 'true' } }),
        h('span', { className: 'zzz', attrs: { 'aria-hidden': 'true' } }),
        decor,
      );
    } else {
      view.root.classList.add(...POS[team].split(' '));
      view.minus = h('button', { className: 'btn btn-step btn-minus', text: o.minusLabel, attrs: { type: 'button' }, on: { click: () => o.onMinus(team) } });
      view.plus = h('button', { className: 'btn btn-step btn-plus', text: o.plusLabel, attrs: { type: 'button' }, on: { click: () => o.onPlus(team) } });
      view.root.append(
        h('span', { className: 'window', attrs: { 'aria-hidden': 'true' } }),
        h('span', { className: 'cloud', attrs: { 'aria-hidden': 'true' } }),
        decor,
        label,
        seats,
        h('div', { className: 'room-steps' }, [view.minus, view.plus]),
      );
    }
    return view;
  };

  for (const team of TEAMS) rooms[team] = makeRoom(team);
  const sign = h('span', { className: 'sign', attrs: { 'aria-hidden': 'true' } });
  const el = h('div', { className: 'floor' }, [...ROOMS.map((t) => rooms[t].root), rooms.cash.root, sign, walkers]);

  // ---- 席と寝ている人 ----
  const seatEl = (team: Team): HTMLElement => {
    if (team === 'cash') {
      const s = h('span', { className: 'seat sleeper' }, [person(o.color('cash'))]);
      // 待機の人は、ばらばらの速さでうろうろする
      s.style.setProperty('--wander', `${2.4 + Math.random() * 2.4}s`);
      s.style.setProperty('--delay', `${-Math.random() * 3}s`);
      s.style.setProperty('--dx', `${(Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 8)}px`);
      return s;
    }
    return h('span', { className: 'seat' }, [
      person(o.color(team)),
      h('span', { className: 'desk', attrs: { 'aria-hidden': 'true' } }, [h('span', { className: 'pc' })]),
    ]);
  };

  const sync = (team: Team, n: number) => {
    const seats = rooms[team].seats;
    while (seats.children.length < n) seats.append(seatEl(team));
    while (seats.children.length > n) seats.lastElementChild?.remove();
  };

  /** 職員が歩いて移る。from の席を消し、to に席を足して、そのあいだを歩く人を出す */
  const walk = (from: Team, to: Team) => {
    const fromSeat = rooms[from].seats.lastElementChild as HTMLElement | null;
    const start = fromSeat?.querySelector('.person')?.getBoundingClientRect();
    const faceText = fromSeat?.querySelector('.face')?.textContent ?? '';
    fromSeat?.remove();
    const seat = seatEl(to);
    rooms[to].seats.append(seat);
    const target = seat.querySelector<HTMLElement>('.person');
    if (!start || !target || reducedMotion()) return;
    const end = target.getBoundingClientRect();
    const base = el.getBoundingClientRect();
    const w = person(o.color(to === 'cash' ? from : to));
    w.classList.add('walker');
    (w.firstElementChild as HTMLElement).textContent = faceText;
    w.style.left = `${start.left - base.left}px`;
    w.style.top = `${start.top - base.top}px`;
    walkers.append(w);
    target.style.visibility = 'hidden';
    requestAnimationFrame(() => {
      w.style.transition = `transform ${WALK_MS}ms ease-in-out`;
      w.style.transform = `translate(${end.left - start.left}px, ${end.top - start.top}px)`;
    });
    window.setTimeout(() => {
      w.remove();
      target.style.visibility = '';
    }, WALK_MS + 30);
  };

  const reactions: Partial<Record<Team, { kind: Reaction; left: number }>> = {};

  // ---- ときどき席を立って少し歩く ----
  let running = false;
  const strollTimer = window.setInterval(() => {
    if (!running || reducedMotion()) return;
    const candidates = ROOMS.flatMap((t) => [...rooms[t].seats.querySelectorAll<HTMLElement>('.seat:not(.strolling) .person')]);
    const p = candidates[Math.floor(Math.random() * candidates.length)];
    if (!p) return;
    const seat = p.parentElement as HTMLElement;
    seat.classList.add('strolling');
    // 部屋の内側へ歩く（はみ出さないように、席が並びの左半分なら右へ、右半分なら左へ）
    const box = seat.parentElement as HTMLElement;
    const inward = seat.offsetLeft + seat.offsetWidth / 2 < box.clientWidth / 2 ? 1 : -1;
    p.style.setProperty('--sx', `${inward * (12 + Math.random() * 22)}px`);
    p.style.setProperty('--sy', `${-(2 + Math.random() * 10)}px`);
    p.addEventListener('animationend', () => seat.classList.remove('strolling'), { once: true });
  }, STROLL_EVERY_MS);

  return {
    el,
    /** 人数・顔・ボタンを合わせる */
    render(alloc: Record<Team, number>, faceOf: (team: Team) => Face, canPlus: (t: Team) => boolean, canMinus: (t: Team) => boolean) {
      for (const team of TEAMS) {
        const room = rooms[team];
        sync(team, alloc[team]);
        room.count.textContent = o.count(alloc[team]);
        const face = o.faceChar(faceOf(team));
        for (const f of room.seats.querySelectorAll<HTMLElement>('.face')) f.textContent = face;
        room.seats.setAttribute('aria-label', `${o.name(team)} ${o.count(alloc[team])} ${face}`);
        // 部屋の調子：明るさ・パソコンの色・モニターの矢印・雨雲
        room.root.dataset.mood = faceOf(team);
        if (room.plus) room.plus.disabled = !canPlus(team);
        if (room.minus) room.minus.disabled = !canMinus(team);
      }
    },
    /** ＋1（待機 → 部屋）・−1（部屋 → 待機） */
    move(team: Team, dir: 'plus' | 'minus') {
      if (dir === 'plus') walk('cash', team);
      else walk(team, 'cash');
    },
    pop(team: Team, text: string, face: Face, ms: number) {
      const pop = h('span', { className: `pop pop-${face}`, text });
      pop.style.animationDuration = `${ms}ms`;
      pop.addEventListener('animationend', () => pop.remove());
      rooms[team].pops.append(pop);
    },
    /** ニュースへの反応を始める。months か月たつと消える */
    react(teams: Team[], kind: Reaction, months: number) {
      for (const team of teams) {
        reactions[team] = { kind, left: months };
        rooms[team].root.dataset.react = kind;
      }
    },
    /** 1か月たった：反応の残りを減らし、季節と事務所の育ち具合を合わせる */
    month(season: Season, level: number) {
      for (const team of TEAMS) {
        const r = reactions[team];
        if (!r) continue;
        r.left--;
        if (r.left <= 0) {
          delete reactions[team];
          delete rooms[team].root.dataset.react;
        }
      }
      el.dataset.season = season;
      el.dataset.level = String(level);
    },
    setRunning(r: boolean) {
      running = r;
      el.classList.toggle('running', r);
    },
    dispose() {
      clearInterval(strollTimer);
      clearTimeout(bubbleTimer);
    },
  };
}
