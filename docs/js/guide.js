/* 처음 온 사람을 위한 4단계 안내.
   고민 하나(조각 9개)가 쪼개지고, 골라지고, 도구를 만나, 피라미드로 쌓이는 과정을 같은 조각으로 보여 준다.
   카드 열기는 해시(#N)로, 목록 이동은 '전체' 칩 클릭으로 app.js에 맡긴다. */
(() => {
  const root = document.getElementById('start-guide');
  if (!root || !window.FRAMEWORKS_DATA) return;

  // leaves: [이름, 비중(%)]. 앞 3개는 첫째 갈래, 뒤 3개는 둘째 갈래. 비중은 설명용 예시이고 합이 100이다.
  const SCENARIOS = [
    {
      worry: '이익이 줄었어요', question: '이익이 왜 줄었나?',
      branches: ['매출이 줄었다', '비용이 늘었다'],
      leaves: [['단가 하락', 45], ['판매량 감소', 34], ['반품 증가', 5], ['원재료비', 9], ['인건비', 4], ['임차료', 3]],
      tool: 31, answer: '효과 없는 할인부터 멈춥니다', proof: '이익 방정식으로 확인한 숫자'
    },
    {
      worry: '신제품이 안 팔려요', question: '신제품이 왜 안 팔리나?',
      branches: ['고객이 모른다', '알아도 안 산다'],
      leaves: [['광고 도달 부족', 8], ['매장 노출 부족', 6], ['헷갈리는 이름', 4], ['필요를 못 느낌', 48], ['기존 제품과 비슷', 29], ['가격 부담', 5]],
      tool: 24, answer: '기능보다 쓸 이유를 먼저 보여 줍니다', proof: '고객 인터뷰로 확인한 할 일'
    },
    {
      worry: '출시가 늦어져요', question: '출시가 왜 늦어지나?',
      branches: ['일하는 시간', '기다리는 시간'],
      leaves: [['개발 작업', 9], ['검수', 7], ['재작업', 5], ['승인 대기', 44], ['자료 대기', 30], ['회의 일정', 5]],
      tool: 52, answer: '승인 단계부터 줄입니다', proof: '프로세스 분해로 잰 단계별 시간'
    }
  ];

  // 흩어진 상태의 자리: [가로 비율, 세로 비율, 기울기]. 순서는 질문, 갈래 2개, 잎 6개
  const TANGLE = [[.5, .5, -3], [.27, .3, 9], [.74, .72, -8], [.14, .62, -14], [.4, .17, 6], [.63, .24, -11], [.86, .38, 13], [.33, .82, -6], [.56, .85, 10]];

  const stage = root.querySelector('.gs-stage');
  const caption = root.querySelector('.gs-caption');
  const desc = root.querySelector('.gs-desc');
  const mainBtn = root.querySelector('.gs-main');
  const subBtn = root.querySelector('.gs-sub');
  const note = root.querySelector('.gs-note');
  const stepBtns = [...root.querySelectorAll('.gs-step')];
  const worryBtns = [...root.querySelectorAll('.gs-worry')];
  const fw = id => window.FRAMEWORKS_DATA.frameworks.find(f => f.id === id);

  const s = { sc: 0, step: 1, done: false, picks: [], left: null };
  let timer = null;

  /* ---------- 무대 요소: 한 번만 만들고 계속 재사용한다 ---------- */
  const make = (tag, cls, parent = stage) => {
    const n = document.createElement(tag);
    n.className = cls;
    if (tag === 'button') n.type = 'button';
    parent.appendChild(n);
    return n;
  };
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'gs-lines');
  svg.setAttribute('aria-hidden', 'true');
  stage.appendChild(svg);

  const label = (n) => { n.innerHTML = '<span class="gs-tag"></span><span class="gs-label"></span>'; return n; };
  const q = label(make('div', 'gs-piece gs-q'));
  const branches = [0, 1].map(i => label(make('div', `gs-piece gs-branch gs-side-${i}`)));
  const leaves = [0, 1, 2, 3, 4, 5].map(i => {
    const n = label(make('button', `gs-piece gs-leaf gs-side-${i < 3 ? 0 : 1}`));
    n.addEventListener('click', () => pick(i));
    return n;
  });
  const bars = leaves.map((_, i) => {
    const n = make('div', `gs-bar gs-side-${i < 3 ? 0 : 1}`);
    n.innerHTML = '<span></span>';
    n.setAttribute('aria-hidden', 'true');
    return n;
  });
  const tool = make('button', 'gs-piece gs-tool');
  tool.innerHTML = '<span class="gs-thumb"></span><span class="gs-tag"></span><span class="gs-label"></span>';
  tool.addEventListener('click', () => openCard(sc().tool));
  const pieces = [q, ...branches, ...leaves, tool];
  pieces.forEach((n, i) => n.style.setProperty('--i', i));

  const sc = () => SCENARIOS[s.sc];
  const ranked = () => sc().leaves.map((l, i) => [i, l[1]]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const openCard = id => { location.hash = '#' + id; };
  const setText = (n, text, tag = '') => {
    n.querySelector('.gs-label').textContent = text;
    n.querySelector('.gs-tag').textContent = tag;
  };

  // 조각을 중심 좌표로 놓는다. 자리가 없으면(null) 무대 아래로 떨어뜨린다.
  const place = (n, p, H, i) => {
    n.classList.toggle('is-out', !p);
    if (!p) {
      // 넓은 조각은 기울면 모서리가 올라오므로 너비의 절반만큼 더 내린다
      n.style.transform = `translate(${n._x || 0}px, ${H + 40 + (n._w || 0) / 2}px) rotate(${i % 2 ? 28 : -24}deg)`;
      n.setAttribute('aria-hidden', 'true');
      return;
    }
    n.removeAttribute('aria-hidden');
    n._x = p.x - p.w / 2;
    n._w = p.w;
    n.style.width = p.w + 'px';
    n.style.height = p.h + 'px';
    n.style.transform = `translate(${n._x}px, ${p.y - p.h / 2}px) rotate(${p.r || 0}deg)`;
  };

  const layout = () => {
    const W = stage.clientWidth, H = stage.clientHeight, slim = W < 720;
    const pos = new Map(), lines = [];
    const barPos = [];
    const top2 = ranked().slice(0, 2);
    const elbow = (a, b) => {
      const y1 = a.y + a.h / 2, y2 = b.y - b.h / 2, m = (y1 + y2) / 2;
      lines.push(`M${a.x} ${y1}V${m}H${b.x}V${y2}`);
    };

    if (s.step === 1 && !s.done) {
      [q, ...branches, ...leaves].forEach((n, i) => {
        const [fx, fy, r] = TANGLE[i];
        const w = i === 0 ? (slim ? 210 : 260) : (slim ? 112 : 148);
        const x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, fx * W));
        pos.set(n, { x, y: fy * H, w, h: i === 0 ? 64 : 44, r });
      });
    } else if (s.step === 1) {
      const root0 = { x: W / 2, y: slim ? 40 : 52, w: slim ? 230 : 280, h: 54 };
      pos.set(q, root0);
      branches.forEach((b, k) => {
        const bp = { x: W * (k ? .75 : .25), y: slim ? 122 : 166, w: slim ? W * .44 : 190, h: 46 };
        pos.set(b, bp);
        elbow(root0, bp);
        [0, 1, 2].forEach(j => {
          const lp = slim
            ? { x: bp.x, y: 190 + j * 58, w: W * .42, h: 44 }
            : { x: W * (k * 3 + j + .5) / 6, y: 288, w: W / 6 - 16, h: 52 };
          pos.set(leaves[k * 3 + j], lp);
          if (!slim) elbow(bp, lp);
          else lines.push(`M${bp.x} ${lp.y - (j ? 36 : 45)}V${lp.y - 22}`);
        });
      });
    } else if (s.step === 2 && !s.done) {
      pos.set(q, { x: W / 2, y: slim ? 40 : 52, w: slim ? 230 : 280, h: 54 });
      const cols = slim ? 2 : 3, gapX = slim ? W / 2 : Math.min(250, W / 3), gapY = slim ? 78 : 90;
      leaves.forEach((n, i) => pos.set(n, {
        x: W / 2 + (i % cols - (cols - 1) / 2) * gapX,
        y: (slim ? 128 : 164) + Math.floor(i / cols) * gapY,
        w: slim ? W * .44 : 212, h: 62, r: [-2, 1.5, -1, 2, -1.5, 1][i]
      }));
    } else if (s.step === 2) {
      const lw = slim ? 128 : 170, x0 = slim ? 10 : Math.max(24, W * .1), rowH = (H - 24) / 6;
      const full = W - x0 * 2 - lw - 12 - 56;
      ranked().forEach((i, r) => {
        const y = 12 + rowH * (r + .5), v = sc().leaves[i][1];
        pos.set(leaves[i], { x: x0 + lw / 2, y, w: lw, h: Math.min(46, rowH - 10) });
        barPos[i] = { x: x0 + lw + 12, y, w: full * v / 50, v };
      });
    } else if (s.step === 3) {
      const t = slim ? { x: W / 2, y: H - 116, w: Math.min(226, W - 40), h: 208 } : { x: W * .67, y: H / 2, w: 300, h: 262 };
      pos.set(tool, t);
      top2.forEach((i, k) => {
        const p = slim ? { x: W * (k ? .74 : .26), y: 44, w: W * .44, h: 54 } : { x: W * .24, y: H / 2 + (k ? 58 : -58), w: 210, h: 62 };
        pos.set(leaves[i], p);
        lines.push(slim
          ? `M${p.x} ${p.y + 27}V${(p.y + 27 + t.y - t.h / 2) / 2}H${t.x}V${t.y - t.h / 2}`
          : `M${p.x + p.w / 2} ${p.y}H${(p.x + p.w / 2 + t.x - t.w / 2) / 2}V${t.y}H${t.x - t.w / 2}`);
      });
    } else {
      const base = Math.min(W - 20, 760), h = slim ? 88 : 84, g = 10, y0 = (H - h * 3 - g * 2) / 2 + h / 2;
      pos.set(q, { x: W / 2, y: y0, w: base * (slim ? .74 : .5), h });
      const rw = (base * (slim ? .9 : .75) - g) / 2;
      top2.forEach((i, k) => pos.set(leaves[i], { x: W / 2 + (k ? 1 : -1) * (rw + g) / 2, y: y0 + h + g, w: rw, h }));
      pos.set(tool, { x: W / 2, y: y0 + (h + g) * 2, w: base, h });
    }

    pieces.forEach((n, i) => place(n, pos.get(n), H, i));
    bars.forEach((b, i) => {
      const p = barPos[i];
      b.classList.toggle('is-on', !!p);
      if (!p) return;
      b.style.left = p.x + 'px';
      b.style.top = p.y - 13 + 'px';
      b.style.width = p.w + 'px';
      b.firstElementChild.textContent = p.v + '%';
    });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = lines.map(d => `<path d="${d}" pathLength="1"/>`).join('');
  };

  /* ---------- 문구 ---------- */
  const guessText = () => {
    const top2 = ranked().slice(0, 2);
    const sum = top2.reduce((a, i) => a + sc().leaves[i][1], 0);
    const hit = s.picks.filter(i => top2.includes(i)).length;
    const tail = `두 가지가 전체의 ${sum}%를 차지합니다. 나머지 넷은 내려놓아도 됩니다.`;
    if (s.picks.length < 2) return tail;
    if (hit === 2) return `둘 다 맞혔습니다. ${tail}`;
    if (hit === 1) return `하나는 맞고 하나는 달랐습니다. ${tail}`;
    return `짐작과 달랐습니다. 그래서 숫자로 확인합니다. ${tail}`;
  };

  const copy = () => {
    const t = fw(sc().tool);
    if (s.step === 1 && !s.done) return ['막연한 고민은 답할 수 없습니다. 질문 한 문장으로 바꾸고, 겹치거나 빠지는 것 없이 나눕니다.', '쪼개 보기', '이슈 트리 카드', 1];
    if (s.step === 1) return ['고민 하나가 확인할 수 있는 조각 여섯 개로 나뉘었습니다.', '다음 단계로', '이슈 트리 카드', 1];
    if (s.step === 2 && !s.done) return ['영향이 가장 클 것 같은 두 가지를 눌러 보세요.', s.picks.length === 2 ? '맞는지 확인하기' : '바로 결과 보기', '파레토 분석 카드', 7];
    if (s.step === 2) return [guessText(), '다음 단계로', '파레토 분석 카드', 7];
    if (s.step === 3) return ['문제가 속한 영역에서 도구 하나를 고릅니다. 카드를 누르면 쓰는 법이 열립니다.', '다음 단계로', `${t.name} 카드`, t.id];
    if (s.left === 0) return ['30초가 지났습니다. 답과 이유 두 가지를 모두 말했다면 준비된 것입니다.', '내 문제에 맞는 도구 찾기', '피라미드 원칙 카드', 3];
    if (s.left !== null) return ['맨 위부터 소리 내어 말해 보세요. 답, 이유, 근거 순서입니다.', `${s.left}초 남음, 멈추기`, '피라미드 원칙 카드', 3];
    return ['답을 맨 위에, 이유와 근거를 그 아래에 둡니다. 30초 안에 말할 수 있는지 확인해 보세요.', '30초 말해 보기', '피라미드 원칙 카드', 3];
  };

  const renderCopy = () => {
    const [d, main, sub, card] = copy();
    if (desc.textContent !== d) desc.textContent = d;
    mainBtn.textContent = main;
    subBtn.textContent = sub + ' 보기';
    subBtn.dataset.card = card;
    note.hidden = !(s.step === 4 || (s.step === 2 && s.done));
  };

  const render = () => {
    const c = sc(), t = fw(c.tool), last = s.step === 4, top2 = ranked().slice(0, 2);
    stage.dataset.state = s.step + (s.done ? 'b' : 'a');
    setText(q, last ? c.answer : (s.step === 1 && !s.done ? c.worry : c.question), last ? '답' : '');
    branches.forEach((n, i) => setText(n, c.branches[i]));
    leaves.forEach((n, i) => {
      const [name, v] = c.leaves[i];
      const choosing = s.step === 2 && !s.done;
      setText(n, last ? `${name} ${v}%` : name, last && top2.includes(i) ? '이유 ' + (top2.indexOf(i) + 1) : '');
      n.disabled = !choosing;
      if (choosing) n.setAttribute('aria-pressed', String(s.picks.includes(i)));
      else n.removeAttribute('aria-pressed');
      n.classList.toggle('is-picked', s.step === 2 && s.picks.includes(i));
      n.classList.toggle('is-minor', s.step === 2 && s.done && !top2.includes(i));
      bars[i].classList.toggle('is-minor', !top2.includes(i));
    });
    tool.disabled = s.step !== 3;
    tool.style.setProperty('--tool-color', `var(--cat-${t.category})`);
    setText(tool, last ? c.proof : t.name, last ? '근거' : '추천 도구');
    if (tool.dataset.id !== String(t.id)) {
      tool.dataset.id = t.id;
      tool.querySelector('.gs-thumb').innerHTML = window.VIZ ? window.VIZ.thumb(t) : '';
    }
    stepBtns.forEach((b, i) => {
      if (i + 1 === s.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('is-past', i + 1 < s.step);
    });
    worryBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === s.sc)));
    renderCopy();
    layout();
  };

  /* ---------- 동작 ---------- */
  const stopTimer = () => { clearInterval(timer); timer = null; s.left = null; stage.classList.remove('is-timing'); };
  const go = (step, done = false) => {
    stopTimer();
    if (step === 2 && !done) s.picks = [];
    s.step = step; s.done = done;
    render();
  };
  const pick = (i) => {
    if (s.step !== 2 || s.done) return;
    s.picks = s.picks.includes(i) ? s.picks.filter(x => x !== i) : [...s.picks, i].slice(-2);
    render();
  };
  const startTimer = () => {
    s.left = 30;
    const end = Date.now() + 30000;
    stage.classList.add('is-timing');
    caption.setAttribute('aria-live', 'off'); // 매초 읽어 주지 않도록 끈다
    renderCopy();
    timer = setInterval(() => {
      s.left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (s.left === 0) {
        clearInterval(timer);
        timer = null;
        stage.classList.remove('is-timing');
        caption.setAttribute('aria-live', 'polite');
      }
      renderCopy();
    }, 250);
  };

  mainBtn.addEventListener('click', () => {
    if (s.step <= 2 && !s.done) return go2done();
    if (s.step < 4) return go(s.step + 1);
    if (s.left === 0) { const all = document.querySelector('#filter-chips [data-cat="all"]'); if (all) all.click(); return; }
    if (s.left !== null) { stopTimer(); caption.setAttribute('aria-live', 'polite'); renderCopy(); return; }
    startTimer();
  });
  const go2done = () => { s.done = true; render(); };
  subBtn.addEventListener('click', () => openCard(subBtn.dataset.card));
  stepBtns.forEach((b, i) => b.addEventListener('click', () => go(i + 1)));
  worryBtns.forEach((b, i) => b.addEventListener('click', () => { s.sc = i; go(1); }));

  // 흩어진 조각은 포인터를 따라 조금씩 다르게 밀린다
  stage.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect();
    stage.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3));
    stage.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3));
  });
  stage.addEventListener('pointerleave', () => { stage.style.setProperty('--px', 0); stage.style.setProperty('--py', 0); });

  let lastW = 0;
  new ResizeObserver(() => {
    if (stage.clientWidth === lastW) return;
    lastW = stage.clientWidth;
    stage.classList.add('no-anim');
    layout();
    void stage.offsetWidth;
    stage.classList.remove('no-anim');
  }).observe(stage);

  stage.classList.add('no-anim');
  render();
  void stage.offsetWidth;
  stage.classList.remove('no-anim');
})();
