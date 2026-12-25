/* 처음 온 사람을 위한 5단계 안내.
   문제 정의, 이슈 파악, 가설 수립, 가설 검증, 결론 보고로 이어지는 과정을 같은 조각으로 보여 준다.
   끝나면 내 문제를 고르는 화면으로 이어진다. 카드 열기는 window.openFramework, 목록 이동은 '전체' 칩 클릭으로 app.js에 맡긴다. */
(() => {
  const root = document.getElementById('start-guide');
  if (!root || !window.FRAMEWORKS_DATA) return;

  // leaves: [이슈, 비중(%), 검증에 쓸 프레임워크 번호, 고른 이유]. 앞 3개는 첫째 갈래, 뒤 3개는 둘째 갈래.
  // 비중은 설명용 예시이고 합이 100이다.
  // define: 질문 문장. {due}와 {goal}은 해당 칸을 누르면 채워진다.
  const SCENARIOS = [
    {
      worry: '이익이 줄었습니다', question: '영업이익률이 왜 8%로 떨어졌는가?',
      define: '영업이익률을 {due} {goal} 높이려면 무엇을 바꿔야 하는가?',
      goal: '8%에서 12%로', due: '6개월 안에', owner: '대표이사', ownerTag: '대표이사가 결정할 질문',
      branches: ['판매 수익 감소', '비용 증가'],
      leaves: [
        ['할인 확대', 45, 31, '할인이 이익에 준 영향을 계산합니다'],
        ['저수익 제품 증가', 34, 7, '이익을 만드는 제품을 가려냅니다'],
        ['반품 증가', 5, 6, '반품의 원인을 유형별로 나눕니다'],
        ['원재료비', 9, 35, '원가가 늘어난 활동을 찾습니다'],
        ['인건비', 4, 52, '시간이 많이 드는 업무를 찾습니다'],
        ['임차료', 3, 30, '비용 구조가 사업에 맞는지 봅니다']
      ],
      answer: '할인을 줄이고 고수익 제품에 집중합니다', proof: '할인율과 제품별 이익률 자료'
    },
    {
      worry: '신제품이 팔리지 않습니다', question: '신제품이 왜 월 1천 개만 팔리는가?',
      define: '신제품 월 판매량을 {due} {goal} 늘리려면 무엇을 바꿔야 하는가?',
      goal: '1천 개에서 3천 개로', due: '3개월 안에', owner: '마케팅 본부장', ownerTag: '마케팅 본부장이 결정할 질문',
      branches: ['인지 부족', '구매 이유 부족'],
      leaves: [
        ['광고 도달 부족', 8, 29, '인지부터 구매까지 막힌 단계를 찾습니다'],
        ['매장 노출 부족', 6, 22, '유통과 판촉을 함께 점검합니다'],
        ['제품명 혼동', 4, 23, '고객이 헷갈리는 접점을 찾습니다'],
        ['낮은 필요성', 48, 24, '고객이 제품을 쓰는 이유를 확인합니다'],
        ['차별점 부족', 29, 26, '경쟁 제품과의 거리를 비교합니다'],
        ['가격 부담', 5, 69, '고객이 낼 수 있는 가격을 확인합니다']
      ],
      answer: '고객의 필요에 맞춰 차별점을 다시 제시합니다', proof: '구매를 포기한 고객의 인터뷰'
    },
    {
      worry: '출시가 늦어지고 있습니다', question: '출시에 왜 8주가 걸리는가?',
      define: '출시 기간을 {due} {goal} 줄이려면 무엇을 바꿔야 하는가?',
      goal: '8주에서 5주로', due: '다음 분기까지', owner: '제품 총괄', ownerTag: '제품 총괄이 결정할 질문',
      branches: ['작업 시간', '대기 시간'],
      leaves: [
        ['개발 작업', 9, 66, '일정을 좌우하는 작업을 찾습니다'],
        ['검수', 7, 55, '결함이 생기는 단계를 측정합니다'],
        ['재작업', 5, 5, '재작업의 근본 원인을 찾습니다'],
        ['승인 대기', 44, 53, '승인 책임이 겹치는 곳을 찾습니다'],
        ['자료 대기', 30, 57, '업무 사이의 대기 시간을 측정합니다'],
        ['회의 일정', 5, 60, '업무가 몰리는 곳을 찾습니다']
      ],
      answer: '승인과 자료 요청의 대기 시간부터 줄입니다', proof: '업무 단계별 소요 시간 기록'
    }
  ];

  // 내 문제 고르기: [문제, [[프레임워크 번호, 이 문제에 쓰는 이유] x3]]. 첫 번째가 가장 먼저 쓸 것이다.
  // references/decision-tree.md의 1순위와 순서표를 따른다.
  const PROBLEMS = [
    ['수익성 악화', [[31, '가격, 수량, 비용 중 이익을 줄인 요인을 찾습니다'], [7, '손실이 큰 제품과 고객을 가려냅니다'], [35, '원가가 늘어난 활동을 찾습니다']]],
    ['신사업 검토', [[11, '고객, 경쟁사, 자사를 한 장으로 진단합니다'], [13, '이익을 낼 수 있는 산업인지 판단합니다'], [30, '사업 구조를 한 장으로 설계합니다']]],
    ['신제품 판매 부진', [[24, '고객이 제품을 쓰는 이유를 확인합니다'], [34, '고객의 필요와 제품의 가치를 맞춥니다'], [22, '제품, 가격, 유통, 판촉을 점검합니다']]],
    ['성장 정체', [[15, '제품과 시장에서 성장 방향을 정합니다'], [14, '투자할 사업과 줄일 사업을 나눕니다'], [13, '산업의 수익 구조를 다시 진단합니다']]],
    ['업무 지연', [[52, '업무를 단계별로 나누어 살펴봅니다'], [61, '전체 속도를 늦추는 병목을 찾습니다'], [53, '업무마다 책임자를 분명히 정합니다']]],
    ['팀 동기부여 저하', [[47, '불만 요인과 동기 요인을 나눕니다'], [49, '의욕이 떨어지는 시점을 찾습니다'], [50, '일대일 대화로 실행 계획을 정합니다']]],
    ['조직의 변화 저항', [[62, '변화를 여덟 단계로 추진합니다'], [63, '구성원이 멈춘 단계를 찾습니다'], [64, '변화를 준비하고 정착시키는 틀을 잡습니다']]],
    ['임원 보고 준비', [[3, '결론부터 전달하도록 구성합니다'], [1, '보고할 내용을 빠짐없이 나눕니다'], [7, '강조할 핵심 원인을 고릅니다']]]
  ];
  const ASK = {
    '신사업 검토': '(신사업)에 (기한)까지 (투자 규모)를 투자해야 하는가?',
    '팀 동기부여 저하': '(팀)이 (업무)에 다시 몰입하게 하려면 (기한)까지 무엇을 바꿔야 하는가?',
    '조직의 변화 저항': '(대상 조직)이 (새로운 방식)을 (기한)까지 받아들이게 하려면 무엇을 해야 하는가?',
    '임원 보고 준비': '(보고받는 임원)이 (보고 날짜)에 결정해야 할 것은 무엇인가?'
  };
  const SLOTS = [['goal', '목표'], ['due', '기한'], ['owner', '결정권자']];

  // 흩어진 상태의 자리: [가로 비율, 세로 비율, 기울기]. 순서는 질문, 갈래 2개, 잎 6개
  const TANGLE = [[.5, .5, -3], [.27, .3, 9], [.74, .72, -8], [.14, .62, -14], [.4, .17, 6], [.63, .24, -11], [.86, .38, 13], [.33, .82, -6], [.56, .85, 10]];
  const TANGLE_SLIM = [[.5, .5, -3], [.24, .13, -7], [.72, .87, 6], [.68, .11, 6], [.38, .3, 5], [.2, .7, 7], [.82, .29, -8], [.34, .89, -5], [.64, .7, -6]];

  const stage = root.querySelector('.gs-stage');
  const desc = root.querySelector('.gs-desc');
  const mainBtn = root.querySelector('.gs-main');
  const subBtn = root.querySelector('.gs-sub');
  const extraBtn = root.querySelector('.gs-extra');
  const prevBtn = root.querySelector('.gs-prev');
  const actions = root.querySelector('.gs-actions');
  const box = root.querySelector('.gs-box');
  const lead = root.querySelector('.gs-lead');
  const mineBtn = root.querySelector('.gs-mine');
  const stepBtns = [...root.querySelectorAll('.gs-step')];
  const worryBtns = [...root.querySelectorAll('.gs-worry')];
  const fw = id => window.FRAMEWORKS_DATA.frameworks.find(f => f.id === id);

  const s = { sc: 0, step: 1, done: false, def: [], picks: [], left: null, find: false, prob: null, form: false, sec: 1, undo: null, copied: false };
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
  const slots = SLOTS.map(([key]) => {
    const n = label(make('button', 'gs-piece gs-slot'));
    n.addEventListener('click', () => fill(key));
    return n;
  });
  const tools = [0, 1].map(() => {
    const n = make('button', 'gs-piece gs-tool');
    n.innerHTML = '<span class="gs-thumb"></span><span class="gs-tag"></span><span class="gs-label"></span>';
    n.addEventListener('click', () => openCard(Number(n.dataset.id)));
    return n;
  });
  const [proof] = tools; // 5단계에서는 첫 카드가 근거 블록이 된다
  const pieces = [q, ...branches, ...leaves, ...tools, ...slots];
  const finder = make('div', 'gs-finder');
  finder.hidden = true;
  finder.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.prob) { s.prob = Number(b.dataset.prob); render(); finder.querySelector('button').focus({ preventScroll: true }); }
    else openCard(Number(b.dataset.id));
  });
  pieces.forEach((n, i) => n.style.setProperty('--i', i));

  const sc = () => SCENARIOS[s.sc];
  const ranked = () => sc().leaves.map((l, i) => [i, l[1]]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const openCard = id => window.openFramework(id);
  const thumb = f => window.vizThumb(f);
  const setText = (n, text, tag = '') => {
    n.querySelector('.gs-label').textContent = text.replace(/%(?=[가-힣])/g, '%\u2060'); // '8%'와 조사가 갈라지지 않게 붙인다
    n.querySelector('.gs-tag').textContent = tag;
  };

  // 조각을 중심 좌표로 놓는다. 자리가 없으면(null) 무대 아래로 떨어뜨린다.
  const place = (n, p, H, i) => {
    n.classList.toggle('is-out', !p);
    if (!p) {
      // 넓은 조각은 기울면 모서리가 올라오므로 너비의 절반만큼 더 내린다
      n.style.transform = `translate(${n._x || 0}px, ${H + 40 + (n._w || n.offsetWidth) / 2}px) rotate(${i % 2 ? 28 : -24}deg)`;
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

    if (s.find) {
      // 조각을 모두 치우고 내 문제 고르기 화면을 보인다
    } else if (s.step === 1) {
      const w = Math.min(W - 24, 720), g = slim ? 8 : 16, sw = (w - g * 2) / 3;
      pos.set(q, { x: W / 2, y: slim ? 92 : 104, w, h: slim ? 124 : 112 });
      slots.forEach((n, i) => pos.set(n, { x: W / 2 + (i - 1) * (sw + g), y: slim ? 244 : 254, w: sw, h: slim ? 92 : 88 }));
    } else if (s.step === 2 && !s.done) {
      [q, ...branches, ...leaves].forEach((n, i) => {
        const [fx, fy, r] = (slim ? TANGLE_SLIM : TANGLE)[i];
        const w = i === 0 ? (slim ? 210 : 260) : (slim ? 112 : 148);
        const x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, fx * W));
        pos.set(n, { x, y: fy * H, w, h: i === 0 ? 64 : 44, r });
      });
    } else if (s.step === 2) {
      const root0 = { x: W / 2, y: slim ? 40 : 52, w: slim ? 230 : 280, h: 54 };
      pos.set(q, root0);
      branches.forEach((b, k) => {
        const bp = { x: W * (k ? .75 : .25), y: slim ? 122 : 166, w: slim ? W * .44 : 190, h: 46 };
        pos.set(b, bp);
        elbow(root0, bp);
        [0, 1, 2].forEach(j => {
          const lp = slim
            ? { x: bp.x, y: 186 + j * 54, w: W * .42, h: 44 }
            : { x: W * (k * 3 + j + .5) / 6, y: 288, w: W / 6 - 16, h: 52 };
          pos.set(leaves[k * 3 + j], lp);
          if (!slim) elbow(bp, lp);
          else lines.push(`M${bp.x} ${lp.y - (j ? 32 : 41)}V${lp.y - 22}`);
        });
      });
    } else if (s.step === 3) {
      pos.set(q, { x: W / 2, y: slim ? 40 : 52, w: slim ? 230 : 280, h: 54 });
      const cols = slim ? 2 : 3, gapX = slim ? W / 2 : Math.min(250, W / 3), gapY = slim ? 78 : 90;
      leaves.forEach((n, i) => pos.set(n, {
        x: W / 2 + (i % cols - (cols - 1) / 2) * gapX,
        y: (slim ? 128 : 164) + Math.floor(i / cols) * gapY,
        w: slim ? W * .44 : 212, h: 62, r: [-2, 1.5, -1, 2, -1.5, 1][i]
      }));
    } else if (s.step === 4 && s.done) {
      const lw = slim ? 158 : 190, x0 = slim ? 10 : Math.max(24, W * .1), rowH = (H - 24) / 6;
      const full = W - x0 * 2 - lw - 12 - 56;
      ranked().forEach((i, r) => {
        const y = 12 + rowH * (r + .5), v = sc().leaves[i][1];
        pos.set(leaves[i], { x: x0 + lw / 2, y, w: lw, h: Math.min(46, rowH - 10) });
        barPos[i] = { x: x0 + lw + 12, y, w: full * v / 50, v };
      });
    } else if (s.step === 4) {
      const cw = slim ? W * .46 : 256, gap = slim ? W * .02 : 72;
      s.picks.forEach((i, k) => {
        const x = W / 2 + (k ? 1 : -1) * (cw + gap) / 2;
        const p = { x, y: slim ? 34 : 38, w: cw, h: slim ? 48 : 52 };
        const top = slim ? 84 : 92, th = H - top - (slim ? 12 : 14);
        pos.set(leaves[i], p);
        pos.set(tools[k], { x, y: top + th / 2, w: cw, h: th });
        lines.push(`M${x} ${p.y + p.h / 2}V${top}`);
      });
    } else {
      const base = Math.min(W - 20, 760), h = slim ? 88 : 84, g = 10, y0 = (H - h * 3 - g * 2) / 2 + h / 2;
      pos.set(q, { x: W / 2, y: y0, w: base * (slim ? .74 : .5), h });
      const rw = (base * (slim ? .9 : .75) - g) / 2;
      top2.forEach((i, k) => pos.set(leaves[i], { x: W / 2 + (k ? 1 : -1) * (rw + g) / 2, y: y0 + h + g, w: rw, h }));
      pos.set(proof, { x: W / 2, y: y0 + (h + g) * 2, w: base, h });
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
  const verdict = () => {
    const top2 = ranked().slice(0, 2);
    const sum = top2.reduce((a, i) => a + sc().leaves[i][1], 0);
    const hit = s.picks.filter(i => top2.includes(i)).length;
    return hit === 0 ? '가설과 결과가 다릅니다. 이렇게 확인하려고 가설을 세웁니다.'
      : hit === 1 ? `가설 하나는 맞고, 하나는 걸러 냈습니다. 상위 두 이슈가 원인의 ${sum}%입니다.`
      : `가설 두 가지가 맞았습니다. 상위 두 이슈가 원인의 ${sum}%를 차지합니다.`;
  };

  // [설명, 실행 버튼, 보조 링크(없으면 null), 보조 링크가 여는 카드, 셋째 링크(없으면 null)]
  const copy = () => {
    if (s.find && s.prob === null) return ['항목을 고르면 가장 먼저 쓸 프레임워크를 추천합니다.', null, '예시로 돌아가기', null, '70개 전체 보기'];
    if (s.form) return [
      s.copied ? '복사했습니다. 문서나 메신저에 붙여 넣으세요.' : '쓴 내용은 이 브라우저에 자동으로 저장됩니다. 복사해서 문서에 붙여 넣으세요.',
      s.copied ? '다시 복사' : '작성 틀 복사', '추천 프레임워크 보기', null,
      s.text !== template() ? '처음부터 다시 쓰기' : null];
    if (s.find) return [`${josa(fw(PROBLEMS[s.prob][1][0][0]).name)} 시작하세요. 5단계 작성 틀에 내 문제를 채울 수 있습니다.`, loadDraft(s.prob) ? '쓰던 글 이어서 쓰기' : '5단계 작성 틀 열기', '다른 문제 고르기', null, '70개 전체 보기'];
    if (s.step === 1 && !s.done) return ['고민은 막연해도 괜찮습니다. 세 항목을 눌러 답할 수 있는 질문으로 바꿔 보세요.', '한 번에 완성하기', 'SMART 목표 카드 보기', 42, null];
    if (s.step === 1) return ['목표, 기한, 결정권자가 정해져 질문이 구체적으로 바뀌었습니다.', '다음 단계로', 'SMART 목표 카드 보기', 42, null];
    if (s.step === 2 && !s.done) return ['질문에 답하려면 원인부터 찾아야 합니다. 뒤섞인 이슈를 겹치지 않고 빠짐없이 쪼갭니다.', '이슈 쪼개기', '이슈 트리 카드 보기', 1, null];
    if (s.step === 2) return ['큰 이슈가 데이터로 확인할 수 있는 작은 이슈 여섯 개로 나뉘었습니다.', '다음 단계로', '이슈 트리 카드 보기', 1, null];
    if (s.step === 3) return ['영향이 가장 클 것으로 예상하는 이슈 두 가지를 고르세요. 이 예상이 가설입니다.', s.picks.length === 2 ? '이 가설로 진행하기' : '예시 가설로 진행하기', '이슈 트리 카드 보기', 1, null];
    if (s.step === 4 && !s.done) return ['가설마다 맞는 프레임워크가 다릅니다. 카드를 누르면 적용 방법을 볼 수 있습니다.', '가설 검증하기', '가설 다시 고르기', null, null];
    if (s.step === 4) return [verdict(), '다음 단계로', '파레토 분석 카드 보기', 7, null];
    const talk = s.left === null ? '30초 설명 연습' : (s.left === 0 ? '다시 연습하기' : `${s.left}초 남음, 멈추기`);
    const say = s.left === null ? '막연한 고민이 보고할 수 있는 결론으로 바뀌었습니다. 이제 내 문제에 적용해 보세요.'
      : (s.left === 0 ? '30초가 지났습니다. 결론과 이유 두 가지를 모두 설명했다면 보고할 준비가 끝났습니다.' : '결론, 이유, 근거 순서로 설명해 보세요.');
    return [say, '내 문제에 맞는 프레임워크 찾기', '피라미드 원칙 카드 보기', 3, talk];
  };

  // 받침에 맞춰 '로'와 '으로'를 고른다. 영문 약어는 '부터'로 피한다
  const josa = (name) => {
    const code = name.charCodeAt(name.length - 1) - 0xAC00;
    if (code < 0 || code > 11171) return name + '부터';
    const tail = code % 28;
    return name + (tail === 0 || tail === 8 ? '로' : '으로');
  };

  const renderCopy = () => {
    const [d, main, sub, card, extra] = copy();
    if (desc.textContent !== d) desc.textContent = d;
    mainBtn.hidden = !main;
    mainBtn.textContent = main || '';
    subBtn.hidden = !sub;
    subBtn.textContent = sub || '';
    subBtn.dataset.card = card || '';
    extraBtn.hidden = !extra;
    extraBtn.textContent = extra || '';
    prevBtn.hidden = !(s.form && s.undo);
  };

  const renderFinder = () => {
    finder.hidden = !s.find;
    stage.style.height = '';
    if (!s.find) { finder.className = 'gs-finder'; finder.innerHTML = ''; return; }
    finder.classList.toggle('is-result', s.prob !== null && !s.form);
    finder.classList.toggle('is-form', s.form);
    if (s.form) {
      finder.innerHTML = '<textarea class="gs-form" aria-label="5단계 작성 틀" spellcheck="false"></textarea>';
      const area = finder.firstChild;
      area.value = s.text;
      area.addEventListener('input', () => { s.text = area.value; s.copied = false; saveDraft(); renderCopy(); fitForm(); });
      ['keyup', 'click'].forEach(type => area.addEventListener(type, () => {
        const now = [1, 2, 3, 4, 5].filter(n => { const at = headAt(n); return at >= 0 && at <= area.selectionStart; }).pop() || 1;
        if (now !== s.sec) { s.sec = now; markSteps(); }
      }));
      fitForm();
      return;
    }
    finder.innerHTML = s.prob === null
      ? PROBLEMS.map(([name], i) => `<button type="button" class="gs-prob" data-prob="${i}">${name}${loadDraft(i) ? '<span class="gs-tag">작성 중</span>' : ''}</button>`).join('')
      : PROBLEMS[s.prob][1].map(([id, why], i) => {
        const f = fw(id);
        return `<button type="button" class="gs-pick" data-id="${id}" style="--tool-color:var(--cat-${f.category})">
          <span class="gs-thumb">${thumb(f)}</span>
          <span class="gs-pick-text"><span class="gs-tag">${i ? '함께 쓰기' : '가장 먼저'}</span><strong>${f.name}</strong><span>${why}</span></span>
        </button>`;
      }).join('');
  };

  const template = () => {
    const [name, ids] = PROBLEMS[s.prob], url = location.origin + location.pathname;
    return `[${name}] 5단계 작성 틀

1. 문제 정의
   질문: ${ASK[name] || '(지표)를 (기한)까지 (현재 수치)에서 (목표 수치)로 바꾸려면 무엇을 해야 하는가?'}
   결정권자:

2. 이슈 파악 (겹치지 않고 빠짐없이)
   -
   -
   -

3. 가설 수립 (영향이 가장 클 것으로 예상하는 이슈 두 가지)
   가설 1:
   가설 2:

4. 가설 검증 (맞는 프레임워크로 확인)
${ids.map(([id]) => `   ${fw(id).name}: ${url}#${id}`).join('\n')}
   검증 결과:

5. 결론 보고 (30초 안에 설명)
   결론:
   이유 1:
   이유 2:
   근거:
`;
  };

  // 쓴 글은 문제별로 브라우저에 보관한다. 저장이 막힌 브라우저에서는 페이지를 닫을 때까지만 남는다.
  // '처음부터 다시 쓰기'를 누르기 전의 글도 하나 남겨 둔다.
  const memo = {};
  const keep = (kind, i, text) => {
    const key = `strategy-${kind}:${PROBLEMS[i][0]}`;
    memo[key] = text;
    try { if (text) localStorage.setItem(key, text); else localStorage.removeItem(key); } catch (e) { /* 메모리에만 남긴다 */ }
  };
  const recall = (kind, i) => {
    const key = `strategy-${kind}:${PROBLEMS[i][0]}`;
    if (key in memo) return memo[key];
    try { return localStorage.getItem(key); } catch (e) { return null; }
  };
  const loadDraft = i => recall('draft', i);
  const written = () => (s.text === template() ? null : s.text);
  const saveDraft = () => keep('draft', s.prob, written());
  const openForm = (sec = 1) => {
    s.form = true; s.copied = false; s.undo = recall('before', s.prob); s.sec = sec;
    s.text = loadDraft(s.prob) || template();
    render();
  };

  /* ----- 작성 틀 안의 단계 이동 ----- */
  // 번호를 지웠으면 단계 이름으로, 이름을 고쳤으면 번호로 찾는다
  const headAt = n => {
    const name = stepBtns[n - 1].lastElementChild.textContent.trim();
    const m = [`${n}\\. *${name}`, ` *${name}`, `${n}\\. `].reduce((hit, x) => hit || new RegExp(`(^|\\n)${x}`).exec(s.text), null);
    return m ? m.index + m[1].length : -1;
  };
  const markSteps = () => stepBtns.forEach((b, i) => {
    const on = s.form ? i + 1 === s.sec : i + 1 === (s.find ? 1 : s.step); // 문제를 고르는 동안은 문제 정의 단계다
    if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    b.classList.toggle('is-past', s.find || i + 1 < s.step);
  });
  // 좁은 화면에서는 틀을 글 길이만큼 늘려 한 번에 보이게 한다
  const fitForm = () => {
    const area = finder.querySelector('.gs-form');
    stage.style.height = area && stage.clientWidth < 720 ? Math.max(326, area.scrollHeight) + 'px' : '';
  };
  const jump = (n) => {
    const area = finder.querySelector('.gs-form'), at = headAt(n);
    s.sec = n;
    markSteps();
    if (at < 0) return;
    const cs = getComputedStyle(area), ghost = document.createElement('div');
    ghost.style.cssText = 'position:absolute;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word;box-sizing:border-box';
    ['font', 'lineHeight', 'letterSpacing', 'wordBreak', 'paddingLeft', 'paddingRight', 'fontVariationSettings'].forEach(k => { ghost.style[k] = cs[k]; });
    ghost.style.width = area.clientWidth + 'px';
    ghost.textContent = s.text.slice(0, at) || '';
    finder.appendChild(ghost);
    const y = at ? ghost.offsetHeight : 0;
    ghost.remove();
    if (area.scrollHeight > area.clientHeight + 2) area.scrollTop = y;
    else window.scrollTo({ top: area.getBoundingClientRect().top + window.scrollY + y - 72 - stepBtns[0].offsetHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (matchMedia('(pointer: fine)').matches) { area.focus({ preventScroll: true }); area.setSelectionRange(at, at); }
  };

  const copyTemplate = async () => {
    const ok = await window.copyText(s.text);
    s.copied = ok;
    renderCopy();
    if (ok) return;
    const area = finder.querySelector('textarea');
    area.focus();
    area.select();
    desc.textContent = '자동으로 복사하지 못했습니다. 선택된 내용을 직접 복사해 주세요.';
  };

  const render = () => {
    const c = sc(), last = s.step === 5, top2 = ranked().slice(0, 2);
    box.classList.toggle('is-choosing', s.find && s.prob === null);
    box.classList.toggle('is-writing', s.form);
    lead.textContent = s.form ? '내 문제에 맞게 빈칸을 채우세요.'
      : s.find && s.prob !== null ? `'${PROBLEMS[s.prob][0]}'에 맞는 프레임워크입니다.`
      : s.find ? '내 문제와 가장 가까운 항목을 고르세요.' : '가상의 예시로 전체 과정을 확인하세요.';
    mineBtn.setAttribute('aria-pressed', String(s.find));
    stage.dataset.state = s.find ? '6' : s.step + (s.done ? 'b' : 'a');
    if (s.step === 1) {
      const has = key => s.def.includes(key);
      const text = c.define.replace('{due}', has('due') ? c.due : '(기한)').replace('{goal}', has('goal') ? c.goal : '(목표)');
      setText(q, s.def.length ? text : c.worry, has('owner') ? c.ownerTag : (s.def.length ? '작성 중인 질문' : '처음 떠오른 고민'));
    } else setText(q, last ? c.answer : c.question, last ? '결론' : '');
    slots.forEach((n, i) => {
      const [key, name] = SLOTS[i], on = s.def.includes(key);
      setText(n, on ? c[key] : '정하기', name);
      n.disabled = s.step !== 1 || on;
      n.classList.toggle('is-set', on);
    });
    branches.forEach((n, i) => setText(n, c.branches[i]));
    leaves.forEach((n, i) => {
      const [name, v] = c.leaves[i];
      const choosing = s.step === 3 && !s.find, hypo = s.step === 4 && s.picks.includes(i);
      setText(n, last ? `${name} ${v}%` : name, last && top2.includes(i) ? '이유 ' + (top2.indexOf(i) + 1) : (hypo ? (s.done ? '가설' : '가설 ' + (s.picks.indexOf(i) + 1)) : ''));
      n.disabled = !choosing;
      if (choosing) n.setAttribute('aria-pressed', String(s.picks.includes(i)));
      else n.removeAttribute('aria-pressed');
      n.classList.toggle('is-picked', s.step === 3 && s.picks.includes(i));
      n.classList.toggle('is-minor', s.step === 4 && s.done && !top2.includes(i));
      bars[i].classList.toggle('is-minor', !top2.includes(i));
    });
    tools.forEach((n, k) => {
      const [, , id, why] = c.leaves[s.picks[k] ?? top2[k]], f = fw(id);
      n.disabled = s.step !== 4 || s.done || s.find;
      n.style.setProperty('--tool-color', `var(--cat-${f.category})`);
      setText(n, last ? c.proof : f.name, last ? '근거' : why);
      if (n.dataset.id !== String(id)) { n.dataset.id = id; n.querySelector('.gs-thumb').innerHTML = thumb(f); }
    });
    markSteps();
    worryBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(!s.find && i === s.sc)));
    renderFinder();
    renderCopy();
    layout();
  };

  /* ---------- 동작 ---------- */
  const stopTimer = () => { clearInterval(timer); timer = null; s.left = null; stage.classList.remove('is-timing'); };
  const go = (step, done = false) => {
    stopTimer();
    if (step === 1 && !done) s.def = [];
    if (step === 3) s.picks = [];
    if (step === 4) s.picks = [...s.picks, ...ranked().filter(i => !s.picks.includes(i))].slice(0, 2); // 고르지 않았으면 예시 가설로 채운다
    s.step = step; s.done = done; s.find = false; s.prob = null; s.form = false; s.copied = false;
    render();
  };
  const fill = (key) => {
    if (s.step !== 1 || s.def.includes(key)) return;
    s.def = [...s.def, key];
    s.done = s.def.length === SLOTS.length;
    render();
  };
  const pick = (i) => {
    if (s.step !== 3) return;
    s.picks = s.picks.includes(i) ? s.picks.filter(x => x !== i) : [...s.picks, i].slice(-2);
    render();
  };
  const startTimer = () => {
    clearInterval(timer);
    s.left = 30;
    const end = Date.now() + 30000;
    stage.classList.remove('is-timing');
    void stage.offsetWidth; // 다시 시작할 때 막대를 처음부터 줄인다
    stage.classList.add('is-timing');
    renderCopy();
    timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (left === s.left) return;
      s.left = left;
      if (left === 0) { clearInterval(timer); timer = null; stage.classList.remove('is-timing'); }
      renderCopy();
    }, 250);
  };
  const openFinder = () => {
    stopTimer();
    s.step = 5; s.done = false; s.find = true; s.prob = null; s.form = false; s.copied = false;
    render();
  };
  const showAll = () => { const all = document.querySelector('#filter-chips [data-cat="all"]'); if (all) all.click(); };
  const finish = () => { if (s.step === 1) s.def = SLOTS.map(x => x[0]); s.done = true; render(); };

  const toTop = () => window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY - 76, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const leaveForm = (act) => {
    const long = s.form && box.getBoundingClientRect().top < 64;
    act();
    if (long) toTop();
  };

  mainBtn.addEventListener('click', () => {
    if (s.form) return copyTemplate();
    if (s.find) return openForm();
    if ([1, 2, 4].includes(s.step) && !s.done) return finish();
    if (s.step < 5) return go(s.step + 1);
    openFinder();
  });
  subBtn.addEventListener('click', () => {
    if (s.step === 4 && !s.done && !s.find) return go(3);
    if (!s.find) return openCard(Number(subBtn.dataset.card));
    if (s.form) return leaveForm(() => { s.form = false; s.copied = false; render(); });
    if (s.prob === null) return go(1);
    openFinder();
  });
  // 지금 글은 '이전 글'로 남기고 다른 글로 바꾼다
  const swapText = (next) => {
    s.undo = written();
    s.text = next;
    s.copied = false;
    s.sec = 1;
    keep('before', s.prob, s.undo);
    saveDraft();
    render();
  };
  prevBtn.addEventListener('click', () => { if (s.undo) swapText(s.undo); });
  extraBtn.addEventListener('click', () => {
    if (s.form) return swapText(template());
    if (s.find) return showAll();
    if (s.left) { stopTimer(); renderCopy(); } else startTimer();
  });
  stepBtns.forEach((b, i) => b.addEventListener('click', () => {
    // 내 문제를 고른 뒤에는 예시로 돌아가지 않고 작성 틀의 해당 단계로 간다
    if (!s.find || s.prob === null) return go(i + 1);
    if (!s.form) openForm(i + 1);
    jump(i + 1);
  }));
  mineBtn.addEventListener('click', () => leaveForm(openFinder));
  worryBtns.forEach((b, i) => b.addEventListener('click', () => leaveForm(() => { s.sc = i; go(1); })));

  // 흩어진 조각은 포인터를 따라 조금씩 다르게 밀린다
  stage.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect();
    stage.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3));
    stage.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3));
  });
  stage.addEventListener('pointerleave', () => { stage.style.setProperty('--px', 0); stage.style.setProperty('--py', 0); });

  window.GUIDE = {
    // 검색에서 별칭으로 쓴다: [문구, 프레임워크 번호들]
    phrases: PROBLEMS.map(([name, list]) => [name, list.map(x => x[0])]),
    openFinder: () => {
      openFinder();
      toTop();
    }
  };

  let lastW = 0;
  new ResizeObserver(() => {
    if (stage.clientWidth === lastW) return;
    lastW = stage.clientWidth;
    stage.classList.add('no-anim');
    if (s.form) fitForm();
    layout();
    void stage.offsetWidth;
    stage.classList.remove('no-anim');
  }).observe(stage);

  stage.classList.add('no-anim');
  render();
  void stage.offsetWidth;
  stage.classList.remove('no-anim');
})();
