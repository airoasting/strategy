(() => {
  const state = {
    data: window.FRAMEWORKS_DATA,
    activeCategory: 'all',
    query: '',
    sort: 'default'
  };

  const el = {
    gallery: document.getElementById('gallery'),
    chips:   document.getElementById('filter-chips'),
    search:  document.getElementById('search-input'),
    empty:   document.getElementById('empty-state'),
    modal:   document.getElementById('modal'),
    body:    document.getElementById('modal-content')
  };

  const SPIKE_SVG = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0L9 7L16 8L9 9L8 16L7 9L0 8L7 7z" fill="currentColor"/></svg>`;

  const stars = (n) => {
    const filled = Math.max(0, Math.min(5, Math.round(n)));
    return (
      '<span class="star-fill">' + '★'.repeat(filled) + '</span>' +
      '<span class="star-empty">' + '★'.repeat(5 - filled) + '</span>'
    );
  };

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));

  const cat = (id) =>
    state.data.categories.find(c => c.id === id) || { name: '', color: '#888' };

  const fw = (id) => state.data.frameworks.find(f => f.id === id);

  const catVar = (id) => `var(--cat-${id})`;

  const counts = () => {
    const m = {};
    state.data.frameworks.forEach(f => { m[f.category] = (m[f.category] || 0) + 1; });
    return m;
  };

  const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

  const setActiveChip = (catId) => {
    document.querySelectorAll('.chip').forEach(b =>
      b.setAttribute('aria-selected', b.dataset.cat === catId ? 'true' : 'false')
    );
    // 좁은 화면에서는 칩 줄이 가로로 밀리므로 선택한 칩을 가운데로 옮긴다
    const on = el.chips.querySelector('[aria-selected="true"]');
    if (on && el.chips.scrollWidth > el.chips.clientWidth + 1) {
      el.chips.scrollTo({ left: on.offsetLeft - (el.chips.clientWidth - on.offsetWidth) / 2, behavior: motion() });
    }
  };

  const chipHTML = (cats) => cats.map(x => `
    <button class="chip" type="button" data-cat="${x.id}" aria-selected="false">
      <span class="chip-dot" style="background:${x.color}"></span>
      ${esc(x.name)}<span class="chip-count">${x.count}</span>
    </button>
  `).join('');

  // 스티키 바(상단 내비 + 필터) 높이를 실측해, 그보다 살짝 더 스크롤시켜
  // 카테고리 섹션 상단 경계선이 바 밑으로 숨도록 한다.
  const scrollOffset = () => {
    const nav = document.querySelector('.top-nav');
    const filters = document.querySelector('.filters');
    const navH = nav ? nav.offsetHeight : 64;
    const fH = (filters && getComputedStyle(filters).display !== 'none') ? filters.offsetHeight : 0;
    return Math.max(56, navH + fH - 12);
  };

  const bindChipClicks = (container, closeMobile) => {
    container.querySelectorAll('.chip[data-cat]').forEach(btn => {
      if (btn.dataset.cat === 'all') return;
      btn.addEventListener('click', () => {
        clearSearch();
        if (state.sort !== 'default') setSort('default');
        setActiveChip(btn.dataset.cat);
        const catId = btn.dataset.cat;
        if (closeMobile) {
          closeMobileMenu();
          setTimeout(() => {
            const target = document.getElementById('cat-' + catId);
            if (target) smoothScrollTo(target, scrollOffset());
          }, 300);
        } else {
          const target = document.getElementById('cat-' + catId);
          if (target) smoothScrollTo(target, scrollOffset());
        }
      });
    });
  };

  const renderChips = () => {
    const c = counts();
    const total = state.data.frameworks.length;
    const cats = state.data.categories.map(x => ({ ...x, count: c[x.id] || 0 }));
    const html = chipHTML(cats);
    const allChip = `<button class="chip chip-all" type="button" data-cat="all" aria-selected="false">전체<span class="chip-count">${total}</span></button>`;
    el.chips.innerHTML = allChip + html;
    const mobileChips = document.getElementById('mobile-filter-chips');
    if (mobileChips) {
      const allHTML = `<button class="chip chip-all" type="button" data-cat="all" aria-selected="false">전체<span class="chip-count">${total}</span></button>`;
      mobileChips.innerHTML = allHTML + html;
      const allBtn = mobileChips.querySelector('[data-cat="all"]');
      if (allBtn) {
        allBtn.addEventListener('click', () => {
          clearSearch();
          if (state.sort !== 'default') setSort('default');
          document.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-selected', 'false'));
          allBtn.setAttribute('aria-selected', 'true');
          closeMobileMenu();
          setTimeout(() => {
            const target = document.getElementById('library');
            if (target) smoothScrollTo(target, scrollOffset());
          }, 300);
        });
      }
    }
    setActiveChip('all');
    bindChipClicks(el.chips, false);
    if (mobileChips) bindChipClicks(mobileChips, true);

    // 데스크톱 '전체' 칩: 라이브러리 최상단으로 스크롤
    const deskAll = el.chips.querySelector('[data-cat="all"]');
    if (deskAll) {
      deskAll.addEventListener('click', () => {
        clearSearch();
        if (state.sort !== 'default') setSort('default');
        document.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-selected', 'false'));
        deskAll.setAttribute('aria-selected', 'true');
        const target = document.getElementById('library');
        if (target) smoothScrollTo(target, scrollOffset());
      });
    }
  };

  let _spyObserver = null;
  let _spyScroll = null;
  const initScrollSpy = () => {
    if (_spyObserver) _spyObserver.disconnect();
    if (_spyScroll) window.removeEventListener('scroll', _spyScroll);
    const sections = el.gallery.querySelectorAll('.cat-section');
    if (!sections.length) return;
    _spyObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const catId = entry.target.id.replace('cat-', '');
          setActiveChip(catId);
        }
      });
    }, { rootMargin: '-112px 0px -50% 0px', threshold: 0 });
    sections.forEach(s => _spyObserver.observe(s));

    // 첫 섹션보다 위(히어로 영역)로 스크롤하면 '전체' 칩을 활성화
    const firstSection = sections[0];
    _spyScroll = () => {
      if (firstSection.getBoundingClientRect().top > window.innerHeight * 0.5) {
        setActiveChip('all');
      }
    };
    window.addEventListener('scroll', _spyScroll, { passive: true });
    _spyScroll();
  };

  // sticky 헤더(top-nav 64px + filter ~76px) 보정 후 부드럽게 스크롤
  const smoothScrollTo = (target, offset = 132) => {
    if (target.matches('.cat-section') && target.querySelector('.cat-head')) { target = target.querySelector('.cat-head'); offset += 28 - parseFloat(getComputedStyle(target).paddingTop); }
    const targetY = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: targetY, behavior: motion() });
  };

  // 작은 그림은 처음 한 번만 글자 대비를 맞춘 뒤 다시 쓴다. guide.js도 함께 쓴다.
  const thumbs = new Map();
  const prepareThumbs = () => {
    if (!window.VIZ) return;
    const box = document.createElement('div');
    box.style.cssText = 'position:absolute;left:-9999px;top:0;width:280px;visibility:hidden';
    box.innerHTML = state.data.frameworks.map(f => `<div>${window.VIZ.thumb(f)}</div>`).join('');
    document.body.appendChild(box);
    state.data.frameworks.forEach((f, i) => {
      const svg = box.children[i].querySelector('svg');
      if (svg) fixContrast(svg);
      thumbs.set(f.id, box.children[i].innerHTML);
    });
    box.remove();
  };
  window.vizThumb = (f) => thumbs.get(f.id) || (window.VIZ ? window.VIZ.thumb(f) : '');

  const cardHTML = (f) => {
    const c = cat(f.category);
    const thumb = window.vizThumb(f);
    return `
      <button class="card" type="button" data-id="${f.id}"
              style="--cat-color:${catVar(f.category)}">
        <div class="card-thumb">
          <span class="card-num">${String(f.id).padStart(2,'0')}</span>
          ${thumb}
        </div>
        <div class="card-body">
          <span class="card-cat">${esc(c.name)}</span>
          <h3 class="card-title">${esc(f.name)}</h3>
          <div class="card-alt">${esc(f.altName || '')}</div>
          <p class="card-summary">${esc(f.summary)}</p>
          <div class="card-meta">
            <div class="meta-pair">
              <span class="meta-label">사용 빈도</span>
              <span class="stars" role="img" aria-label="5점 만점에 ${Math.round(f.frequency)}점">${stars(f.frequency)}</span>
            </div>
            <div class="meta-pair">
              <span class="meta-label">효과성</span>
              <span class="stars" role="img" aria-label="5점 만점에 ${Math.round(f.effectiveness)}점">${stars(f.effectiveness)}</span>
            </div>
          </div>
        </div>
      </button>
    `;
  };

  /* ----- 검색: 이름뿐 아니라 상황을 뜻하는 말로도 찾는다 ----- */
  // 데이터의 이름과 설명에 없는 별칭과 상황 표현
  const ALIASES = {
    1: '로직트리 문제 구조화 원인 분해 보고서', 3: '민토 보고서 임원 보고 발표 결론부터 엘리베이터', 5: '다섯 번 왜 재발 방지',
    6: '피쉬본 이시카와 어골도', 7: '8020 우선순위', 8: '회의 의견 충돌', 9: '우선순위 시간관리 바쁘다', 11: '쓰리씨 신사업 시장 조사 경쟁사', 12: '스왓 강점 약점',
    13: '5포스 파이브포스 산업구조 산업 매력도 경쟁사', 14: '사업 포트폴리오', 15: '앤소프 안소프 성장 정체 신시장 매출 정체', 16: '페스트 페스텔 규제 환율 금리',
    17: '사업 포트폴리오', 21: '타깃 세분화 리포지셔닝', 22: '신제품 출시 마케팅믹스', 23: 'CJM 고객 경험 이탈 고객이 떠난다 떠나요', 24: '신제품 판매 부진 니즈 안 팔린다 팔려요 팔립니다 팔리지 않는다',
    25: '카노 기능 우선순위', 27: '깔때기 전환율', 28: '고객 이탈', 29: '아이다 광고 카피', 30: 'BMC 신사업 사업 모델',
    31: '비용을 줄여야 줄이고 줄이려면 이익 감소 수익성 악화 적자 손익 마진 가격 인하 이익이 줄었다 줄어든 원인 떨어졌다 떨어진다 하락 매출 감소 가격 인상 올려야 올릴까 경쟁사가 가격을 내렸다',
    32: '구독 수익화', 33: '린 캔버스', 34: '제품 시장 적합성 PMF', 35: '밸류체인 원가 비용 절감 비용을 줄여야 줄이고 줄이려면', 36: '성과지표', 37: '조직 진단 실행 부진', 38: 'AI 인공지능 도입 디지털 전환', 39: '목표관리 OKRs',
    40: '브리오', 42: '스마트 목표 설정', 43: '나인박스 핵심인재 승계', 45: '채용 기준', 46: '팀 갈등', 47: '동기부여 의욕 저하 번아웃 사기가 떨어졌다 떨어진다', 49: '퇴사 이직 이탈 그만둔다 그만둬요',
    50: '그로우 일대일 면담 원온원', 51: '매슬로우', 52: '업무 지연 리드타임 비용 절감 늦어진다', 53: '역할 책임 R&R 승인 지연 의사결정이 느리다 느려요 늦어진다', 55: '식스시그마 6시그마 육시그마 품질 불량',
    57: '밸류스트림 업무 지연 리드타임 재고가 쌓인다 쌓여요', 61: '병목', 62: '변화 저항 디지털 전환', 63: '변화 저항', 64: '레윈 변화 저항', 65: '일정 관리',
    66: '일정 지연 출시 지연 납기 프로젝트 일정이 밀린다 밀립니다 늦어진다 늦어지고', 67: '스프린트', 68: '적자', 69: '가격 인상 올려야 올릴까 지불의향', 70: '우다 의사결정이 느리다 느려요'
  };
  const split = (s) => String(s).toLowerCase().split(/[\s·\-/()'",.?!~:;ㄱ-ㅎㅏ-ㅣ]+/).filter(Boolean);
  // 뜻을 가르지 않는 말은 검색에서 뺀다
  const STOP = new Set(['어떻게', '왜', '지금', '우리', '너무', '계속', '자꾸', '해야', '합니다', '해야합니다', '싶어요', '싶습니다', '있습니다', '같아요', '어떤', '무엇을', '방법', '위한', '하는', '좋은', '맞는', '프레임워크', '도구', '할까', '할까요', '하나요', '있어요', '필요해요', '필요합니다', '하려면', '하려고', '하고', '싶다', '때', '것', '찾아야', '찾고', '않습니다', '않아요', '않는다']);

  // 첫 검색 때 한 번 만든다. 안내에 나오는 문제 이름도 별칭으로 넣는다(guide.js의 phrases).
  let index = null;
  const searchIndex = () => {
    if (index) return index;
    const first = {}, also = {};
    ((window.GUIDE && window.GUIDE.phrases) || []).forEach(([text, ids]) => ids.forEach((id, i) => {
      const box = i ? also : first;
      box[id] = (box[id] || '') + ' ' + text;
    }));
    index = new Map(state.data.frameworks.map(f => [f.id, [
      f.name + ' ' + f.altName, (ALIASES[f.id] || '') + (first[f.id] || ''), f.summary + cat(f.category).name + (also[f.id] || ''), f.whenToUse.join(' '), f.overview
    ].map(x => { const words = split(x); return { words, joined: words.join('') }; })]));
    return index;
  };

  // 낱말의 첫머리가 맞아야 한다('환율'이 '전환율'에 걸리지 않게). 긴 말은 띄어쓰기가 달라도 찾는다.
  const inField = (x, w) => x.words.some(y => y.startsWith(w)) || (w.length >= (/[가-힣]/.test(w) ? 3 : 5) && x.joined.includes(w));
  const depthOf = (f, w) => searchIndex().get(f.id).findIndex(x => inField(x, w));
  const known = (w) => state.data.frameworks.filter(f => depthOf(f, w) >= 0).length;

  // 그대로 없으면 조사와 어미만 떼어 본다(이익이 → 이익, 저항합니다 → 저항). 영문은 자르지 않는다.
  const ENDING = /(했습니다|합니다|됩니다|입니다|습니다|했어요|해요|돼요|어요|아요|해야|하는데|는데|하기|하는|해서|했다|한다|하다|나요|네요|다|요)$/;
  const JOSA = /(으로|에서|에게|까지|부터|보다|이나|처럼|은|는|이|가|을|를|에|의|도|로|와|과|만)$/;
  const resolve = (word) => {
    const forms = [word];
    if (/[가-힣]$/.test(word)) forms.push(word.replace(ENDING, ''), word.replace(JOSA, ''));
    // 조사가 붙은 꼴이 본문에 우연히 있어도, 더 많은 카드에 나오는 줄기를 고른다
    const best = [...new Set(forms)].filter(w => w.length > 1 || !/[가-힣]/.test(w))
      .map(w => ({ w, df: known(w) })).sort((a, b) => b.df - a.df)[0];
    if (best && best.df) return [{ stem: best.w, weight: Math.log(1 + state.data.frameworks.length / best.df) }];
    // 붙여 쓴 말은 둘로 나누어 본다(신사업보고서 → 신사업, 보고서)
    for (let i = word.length - 2; i >= 2 && /^[가-힣]+$/.test(word); i--) {
      const parts = [word.slice(0, i), word.slice(i)];
      if (parts.every(w => known(w))) return parts.flatMap(resolve);
    }
    return [];
  };

  // 가장 많은 낱말이 맞는 것만 남기고, 드문 낱말이 맞은 것과 이름에 가까운 것을 앞에 둔다.
  // 뜻 있는 낱말이 빠졌으면 partial로 알리고, 이름과 상황 표현에서 맞은 것만 남긴다.
  const searchAll = (q) => {
    let words = split(q);
    // 한 글자는 이름과 별칭에 그대로 있을 때만 찾는다(린)
    if (words.length === 1 && /^[가-힣]$/.test(words[0])) {
      return { items: state.data.frameworks.filter(f => searchIndex().get(f.id).slice(0, 2).some(x => x.words.includes(words[0]))), partial: false };
    }
    const core = words.filter(w => !STOP.has(w) && !/^[가-힣]$/.test(w));
    if (core.length) words = core;
    const hits = words.map(resolve), terms = hits.flat(), whole = split(q).join('');
    // 서술어만 맞고 무엇에 관한 말인지 모르면 엉뚱한 답이 되므로 결과로 치지 않는다(배송이 느려요)
    const verb = (w) => /(요|니다|[가-힣]다)$/.test(w) && !/(합니다|해요|했습니다|했어요|됩니다|돼요|하다|한다|했다|수요|필요|중요)$/.test(w);
    const lost = hits.some(h => !h.length) && words.every((w, i) => !hits[i].length || verb(w));
    if (!terms.length || lost) return { items: [], partial: false };
    const rows = state.data.frameworks.map(f => {
      const row = { f, hit: 0, weight: 0, depth: 0, near: 9, named: searchIndex().get(f.id).slice(0, 2).reduce((n, x) => Math.max(n, x.words.includes(whole) ? 2 : x.joined.includes(whole) ? 1 : 0), 0) };
      terms.forEach(({ stem, weight }) => {
        const at = depthOf(f, stem);
        if (at >= 0) { row.hit++; row.weight += weight; row.depth += at; row.near = Math.min(row.near, at); }
      });
      return row;
    });
    const best = Math.max(...rows.map(r => r.hit));
    const partial = hits.some(h => !h.length) || best < terms.length;
    // 이름과 상황 표현에서 맞은 것이 없을 때만 '언제 쓰는가'에서 맞은 것까지 보인다
    const top = rows.filter(r => r.hit === best), close = top.filter(r => r.near <= 2);
    const items = (!partial ? top : close.length ? close : top.filter(r => r.near <= 3))
      .sort((a, b) => (b.named - a.named) || (b.weight - a.weight) || (a.depth - b.depth) || (b.f.frequency - a.f.frequency) || (a.f.id - b.f.id)).map(r => r.f);
    return { items, partial };
  };

  // 목록은 '목록에서 보기'를 눌렀을 때만 거른다. 다른 곳으로 이동하면 다시 70개를 보인다.
  const setQuery = (q) => {
    if (state.query === q) return;
    state.query = q;
    renderGallery();
    initScrollSpy();
  };
  const clearSearch = () => {
    document.querySelectorAll('.search-input').forEach(x => { x.value = ''; });
    setQuery('');
  };

  // 입력창 바로 아래에 결과를 띄운다. 데스크톱과 모바일 메뉴가 함께 쓴다.
  const bindSearchBox = (input, panel) => {
    if (!input || !panel) return;
    const MAX = 6;
    let active = -1;
    const items = () => [...panel.querySelectorAll('button')];
    const close = () => { panel.hidden = true; active = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
    const mark = (i) => {
      const list = items();
      active = list.length ? (i + list.length) % list.length : -1;
      list.forEach((b, k) => b.setAttribute('aria-selected', String(k === active)));
      if (active < 0) return;
      input.setAttribute('aria-activedescendant', list[active].id);
      list[active].scrollIntoView({ block: 'nearest' });
    };
    const render = () => {
      const q = input.value.trim();
      if (!q) return close();
      const { items: found, partial } = searchAll(q);
      const finderBtn = '<button type="button" class="sr-more" role="option" data-go="finder">문제 유형으로 찾기</button>';
      panel.innerHTML = found.length
        ? (partial ? '<p class="sr-note">일부 낱말만 맞는 결과입니다.</p>' : '') + found.slice(0, MAX).map(f => `
          <button type="button" class="sr-item" role="option" data-id="${f.id}" style="--cat-color:${catVar(f.category)}">
            <span class="sr-num">${String(f.id).padStart(2, '0')}</span>
            <span class="sr-text"><strong>${esc(f.name)}</strong><span>${esc(f.whenToUse[0])}</span></span>
          </button>`).join('') + `<button type="button" class="sr-more" role="option" data-go="list">${found.length > MAX ? `목록에서 ${found.length}개 모두 보기` : '목록에서 보기'}</button>` + (partial ? finderBtn : '')
        : `<p class="sr-empty">'${esc(input.value.trim())}'에 맞는 프레임워크를 찾지 못했습니다.</p>${finderBtn}`;
      items().forEach((b, i) => { b.id = `${panel.id}-${i}`; b.tabIndex = -1; });
      panel.hidden = false;
      active = -1;
      input.setAttribute('aria-expanded', 'true');
    };
    const run = (b) => {
      close();
      closeMobileMenu();
      if (b.dataset.id) return openModal(Number(b.dataset.id));
      if (b.dataset.go === 'finder' && window.GUIDE) { clearSearch(); return window.GUIDE.openFinder(); }
      setQuery(input.value.trim());
      smoothScrollTo(document.getElementById('library'), scrollOffset());
    };
    input.addEventListener('input', () => {
      setQuery('');
      document.querySelectorAll('.search-input').forEach(x => { if (x !== input) x.value = input.value; });
      render();
    });
    input.addEventListener('focus', render);
    input.addEventListener('keydown', e => {
      if (e.isComposing) return;
      if (e.key === 'Escape') { close(); return; }
      if (panel.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mark(active < 0 && e.key === 'ArrowUp' ? -1 : active + (e.key === 'ArrowDown' ? 1 : -1)); }
      if (e.key === 'Enter') { e.preventDefault(); const list = items(); if (list.length) run(list[Math.max(0, active)]); }
    });
    panel.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { e.stopPropagation(); run(b); } });
    document.addEventListener('pointerdown', e => { if (!panel.contains(e.target) && e.target !== input) close(); });
  };

  const bindCardClicks = () => {
    el.gallery.querySelectorAll('.card').forEach(card => {
      card.addEventListener('click', () => openModal(Number(card.dataset.id)));
    });
    el.gallery.querySelectorAll('.more-cards').forEach(btn => btn.addEventListener('click', () => {
      const list = btn.previousElementSibling, n = Number(btn.dataset.n);
      list.classList.remove('is-short-' + n);
      list.children[n].focus({ preventScroll: true });
      btn.remove();
    }));
  };

  const shortList = (items, n, name) => `<div class="gallery${items.length > n ? ` is-short-${n}` : ''}">${items.map(cardHTML).join('')}</div>`
    + (items.length > n ? `<button type="button" class="more-cards" data-n="${n}">${esc(name)} ${items.length}개 모두 보기</button>` : '');

  const renderGallery = () => {
    const q = state.query;
    const bar = document.getElementById('query-bar');
    bar.hidden = !q;
    document.querySelector('.gallery-toolbar').hidden = !!q;

    // 검색 결과: 분류로 나누지 않고 검색창과 같은 순서로 보여 준다
    if (q) {
      const { items, partial } = searchAll(q);
      bar.querySelector('span').textContent = partial ? `'${q}'의 일부 낱말만 맞는 결과 ${items.length}개` : `'${q}' 검색 결과 ${items.length}개`;
      el.empty.hidden = !!items.length;
      el.gallery.innerHTML = items.length ? `<section class="cat-section" id="cat-all"><div class="gallery">${items.map(cardHTML).join('')}</div></section>` : '';
      bindCardClicks();
      return;
    }

    // 정렬 모드: 카테고리 섹션 대신 단일 랭킹 그리드
    if (state.sort !== 'default') {
      const key = state.sort;
      const items = state.data.frameworks
        .slice()
        .sort((a, b) => (b[key] - a[key]) || (b.effectiveness - a.effectiveness) || (b.frequency - a.frequency) || (a.id - b.id));
      if (!items.length) { el.gallery.innerHTML = ''; el.empty.hidden = false; return; }
      el.empty.hidden = true;
      const label = key === 'frequency' ? '사용 빈도순' : '효과성순';
      el.gallery.innerHTML = `
        <section class="cat-section" id="cat-sorted">
          <div class="cat-head">
            <h3><span class="cat-dot" style="background:var(--primary)"></span>${label} 전체</h3>
            <span class="cat-count">${items.length}개</span>
          </div>
          ${shortList(items, 10, label + ' 전체')}
        </section>`;
      bindCardClicks();
      return;
    }

    const sections = state.data.categories.map(c => {
      const items = state.data.frameworks
        .filter(f => f.category === c.id);
      if (!items.length) return '';
      return `
        <section class="cat-section" id="cat-${c.id}" style="--cat-color:${catVar(c.id)}">
          <div class="cat-head">
            <h3><span class="cat-dot"></span>${esc(c.name)}</h3>
            <span class="cat-count">${items.length}개</span>
          </div>
          ${shortList(items, 4, c.name)}
        </section>
      `;
    }).join('');

    if (!sections.trim()) {
      el.gallery.innerHTML = '';
      el.empty.hidden = false;
      return;
    }
    el.empty.hidden = true;
    el.gallery.innerHTML = sections;
    bindCardClicks();
  };

  const setSort = (sort) => {
    state.sort = sort;
    document.querySelectorAll('.sort-btn').forEach(b =>
      b.setAttribute('aria-pressed', b.dataset.sort === sort ? 'true' : 'false'));
    renderGallery();
    initScrollSpy();
  };

  const bindSort = () => {
    document.querySelectorAll('.sort-btn').forEach(btn => {
      btn.addEventListener('click', () => setSort(btn.dataset.sort));
    });
  };

  const bindHeroDemo = () => {
    document.querySelectorAll('.hero-demo-q[data-demo]').forEach(btn => {
      btn.addEventListener('click', () => openModal(Number(btn.dataset.demo)));
    });
    document.querySelectorAll('[data-finder]').forEach(btn => {
      btn.addEventListener('click', () => { if (window.GUIDE) window.GUIDE.openFinder(); });
    });
    document.querySelectorAll('[data-open]').forEach(btn => {
      btn.addEventListener('click', () => openModal(Number(btn.dataset.open)));
    });
    document.querySelector('#query-bar button').addEventListener('click', clearSearch);
  };

  /* ----- 그림 글자의 대비: 바탕과 4.5:1(큰 글자는 3:1)에 못 미치면 검정이나 흰색으로 바꾼다 ----- */
  const fixContrast = (svg) => {
    const parse = (s) => { const m = String(s).match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2], m[3] === undefined ? 1 : +m[3]] : null; };
    const lum = (c) => { const v = c.slice(0, 3).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const over = (top, al, base) => [0, 1, 2].map(i => top[i] * al + base[i] * (1 - al));
    const nodes = [...svg.querySelectorAll('rect,circle,ellipse,polygon,path,text')].map(n => {
      const cs = getComputedStyle(n);
      return { n, text: n.tagName === 'text', fill: cs.fill === 'none' ? null : parse(cs.fill), al: +cs.fillOpacity * +cs.opacity, size: parseFloat(cs.fontSize), m: n.getCTM() };
    });
    let changed = 0;
    nodes.forEach((t, i) => {
      if (!t.text || !t.fill || !t.m) return;
      const b = t.n.getBBox();
      if (!b.width) return;
      const at = new DOMPoint(b.x + b.width / 2, b.y + b.height / 2).matrixTransform(t.m);
      let bg = [245, 245, 240];
      for (let k = 0; k < i; k++) {
        const s = nodes[k];
        if (s.text || !s.fill || !s.m) continue;
        const p = at.matrixTransform(s.m.inverse());
        if (s.n.isPointInFill(p)) bg = over(s.fill, s.al * s.fill[3], bg);
      }
      if (ratio(over(t.fill, t.al, bg), bg) >= (t.size >= 24 ? 3 : 4.5)) return;
      const dark = [26, 26, 26], light = [255, 255, 255];
      t.n.style.fill = ratio(dark, bg) >= ratio(light, bg) ? '#1A1A1A' : '#FFFFFF';
      t.n.style.opacity = t.n.style.fillOpacity = 1;
      changed++;
    });
    return changed;
  };

  window.copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.cssText = 'position:fixed;opacity:0';
      (isOpen() ? el.modal : document.body).appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    }
  };

  /* ----- 그림을 PNG로 저장한다. 도형은 SVG로, 글자는 화면과 같은 웹폰트로 캔버스에 직접 그린다 ----- */
  const saveImage = async (f, svg) => {
    try {
      const { width: W, height: H } = svg.viewBox.baseVal;
      const pad = 40, top = 104, bottom = 52, k = 2;
      const copy = svg.cloneNode(true);
      const from = [...svg.querySelectorAll('*')], to = [...copy.querySelectorAll('*')];
      from.forEach((n, i) => {
        const cs = getComputedStyle(n);
        ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'opacity', 'fill-opacity', 'stroke-opacity'].forEach(name => to[i].style.setProperty(name, cs.getPropertyValue(name)));
      });
      copy.querySelectorAll('text').forEach(n => n.remove());
      copy.setAttribute('width', W * k);
      copy.setAttribute('height', H * k);
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
      await img.decode();

      const canvas = document.createElement('canvas');
      canvas.width = (W + pad * 2) * k;
      canvas.height = (H + top + bottom) * k;
      const c = canvas.getContext('2d'), sans = getComputedStyle(document.body).fontFamily;
      c.fillStyle = '#F5F5F0';
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.drawImage(img, pad * k, top * k, W * k, H * k);
      c.setTransform(k, 0, 0, k, 0, 0);
      c.fillStyle = '#1A1A1A';
      c.font = `700 30px ${sans}`;
      c.fillText(f.name, pad, 62);
      c.fillStyle = '#6B6B66';
      c.font = `400 14px ${sans}`;
      c.fillText(f.altName || '', pad, 86);
      c.fillText(`strategy.airoasting.com/#${f.id}`, pad, H + top + 30);

      const base = svg.getScreenCTM().inverse();
      svg.querySelectorAll('text').forEach(node => {
        const m = base.multiply(node.getScreenCTM());
        const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        let at = 0;
        while (walk.nextNode()) {
          const raw = walk.currentNode.data, text = raw.replace(/\s+/g, ' ').trim();
          if (!text) continue;
          const cs = getComputedStyle(walk.currentNode.parentNode);
          const start = node.getStartPositionOfChar(at);
          at += text.length;
          c.setTransform(k * m.a, k * m.b, k * m.c, k * m.d, k * (m.e + pad), k * (m.f + top));
          c.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          if ('letterSpacing' in c) c.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
          c.fillStyle = cs.fill;
          c.globalAlpha = cs.opacity * cs.fillOpacity;
          c.fillText(text, start.x, start.y);
        }
      });
      const blob = await new Promise(done => canvas.toBlob(done, 'image/png'));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${String(f.id).padStart(2, '0')}_${f.name.replace(/[\\/:*?"<>|\s]+/g, '_')}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      return true;
    } catch (e) { console.error(e); return false; }
  };

  const renderList = (arr) => arr.map(s => `<li>${esc(s)}</li>`).join('');

  const isOpen = () => el.modal.getAttribute('aria-hidden') === 'false';
  let lastFocus = null;

  const showModal = (id) => {
    const f = fw(id);
    if (!f) return;
    const c = cat(f.category);
    const fullViz = window.VIZ ? window.VIZ.full(f) : '';
    const related = (f.related || []).map(rid => {
      const r = fw(rid);
      return r ? `<a data-related="${r.id}">${esc(r.name)}</a>` : '';
    }).join('');

    el.body.innerHTML = `
      <div class="m-layout" style="--cat-color:${catVar(f.category)}">
        <section class="m-stage">
          ${fullViz}
        </section>
        <aside class="m-side">
          <header class="m-head">
          <div class="m-cat-row">
            <span class="m-cat-tag" data-cat="${f.category}">${esc(c.name)}</span>
            <span class="m-cat-num">${String(f.id).padStart(2,'0')}</span>
          </div>
          <h2 class="m-title">${esc(f.name)}</h2>
          <p class="m-alt">${esc(f.altName || '')}</p>
          <div class="m-actions">
            <button type="button" data-act="image">그림 저장</button>
            <button type="button" data-act="link">링크 복사</button>
          </div>
          </header>

          <div class="m-ratings">
            <div class="m-rating-item">
              <span class="m-rating-label">사용 빈도</span>
              <span class="stars" role="img" aria-label="5점 만점에 ${Math.round(f.frequency)}점">${stars(f.frequency)}</span>
            </div>
            <div class="m-rating-item">
              <span class="m-rating-label">효과성</span>
              <span class="stars" role="img" aria-label="5점 만점에 ${Math.round(f.effectiveness)}점">${stars(f.effectiveness)}</span>
            </div>
          </div>

          <div class="m-section">
            <h3>개요</h3>
            <p>${esc(f.overview)}</p>
          </div>

          <div class="m-section">
            <h3>언제 쓰는가</h3>
            <ul>${renderList(f.whenToUse)}</ul>
          </div>

          <div class="m-section">
            <h3>구성 요소</h3>
            <ul>${renderList(f.components)}</ul>
          </div>

          <div class="m-section">
            <h3>사용 절차</h3>
            <ul>${renderList(f.steps)}</ul>
          </div>

          <div class="m-section example">
            <h3>실전 예시</h3>
            <p>${esc(f.example)}</p>
          </div>

          <div class="m-section">
            <h3>한계와 주의점</h3>
            <ul>${renderList(f.limitations)}</ul>
          </div>

          ${related ? `
            <div class="m-section">
              <h3>관련 프레임워크</h3>
              <div class="m-related">${related}</div>
            </div>
          ` : ''}
        </aside>
      </div>
    `;

    el.body.querySelectorAll('[data-related]').forEach(a => {
      a.setAttribute('tabindex', '0');
      a.setAttribute('role', 'link');
      const go = () => {
        openModal(Number(a.dataset.related));
        const side = el.body.querySelector('.m-side');
        if (side) side.scrollTop = 0;
      };
      a.addEventListener('click', e => { e.preventDefault(); go(); });
      a.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });

    // 시각화 요소를 키보드 포커스 + 스크린리더로 접근 가능하게
    el.body.querySelectorAll('.viz-svg [data-tip]').forEach(g => {
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'img');
      const t = g.getAttribute('data-tip-title') || '';
      const d = g.getAttribute('data-tip') || '';
      g.setAttribute('aria-label', (t ? t + '. ' : '') + d);
    });

    // 휴대폰에서는 그림을 읽을 수 있는 크기로 키우고 옆으로 밀어 보게 한다
    const viz = el.body.querySelector('.viz');
    const svg = viz && viz.querySelector('.viz-svg');
    if (svg) {
      const scroll = document.createElement('div');
      scroll.className = 'viz-scroll';
      scroll.tabIndex = 0;
      scroll.setAttribute('role', 'group');
      scroll.setAttribute('aria-label', f.name + ' 그림');
      svg.replaceWith(scroll);
      scroll.appendChild(svg);
      const bar = document.createElement('div');
      bar.className = 'viz-bar';
      bar.innerHTML = '<span></span><button type="button"></button>';
      const zoom = (fit, at = 0) => {
        viz.classList.toggle('is-fit', fit);
        bar.firstChild.textContent = fit ? '그림을 누르면 글자가 커집니다.' : '옆으로 밀어서 보세요.';
        bar.lastChild.textContent = fit ? '크게 보기' : '한눈에 보기';
        if (!fit) scroll.scrollLeft = at * scroll.scrollWidth - scroll.clientWidth / 2;
      };
      bar.lastChild.addEventListener('click', () => zoom(!viz.classList.contains('is-fit')));
      scroll.addEventListener('click', e => {
        if (!viz.classList.contains('is-fit') || !bar.offsetWidth) return;
        e.stopPropagation();
        const r = svg.getBoundingClientRect();
        zoom(false, (e.clientX - r.left) / r.width);
      }, true);
      zoom(true);
      viz.prepend(bar);
    }

    const say = (btn, text) => {
      const before = btn.dataset.label || (btn.dataset.label = btn.textContent);
      btn.textContent = text;
      clearTimeout(btn._t);
      btn._t = setTimeout(() => { btn.textContent = before; }, 2000);
    };
    el.body.querySelector('[data-act="link"]').addEventListener('click', async e => {
      const btn = e.currentTarget, url = `${location.origin}${location.pathname}#${f.id}`;
      say(btn, await window.copyText(url) ? '복사했습니다' : '복사하지 못했습니다');
    });
    el.body.querySelector('[data-act="image"]').addEventListener('click', async e => {
      const btn = e.currentTarget;
      say(btn, await saveImage(f, svg) ? '저장했습니다' : '저장하지 못했습니다');
    });

    const wasOpen = isOpen();
    if (!wasOpen) lastFocus = document.activeElement;
    el.modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    [...document.body.children].forEach(n => { if (n !== el.modal && !n.classList.contains('fw-tooltip')) n.inert = true; });
    el.modal.scrollTop = 0;
    if (svg) fixContrast(svg);
    if (!wasOpen) el.modal.querySelector('.modal-close').focus({ preventScroll: true });
  };

  const hideModal = () => {
    if (!isOpen()) return;
    el.modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    [...document.body.children].forEach(n => { n.inert = false; });
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
  };

  // 카드를 열 때 방문 기록을 하나 쌓아, 뒤로 가면 사이트를 떠나지 않고 카드만 닫히게 한다.
  const openModal = (id) => {
    if (!fw(id)) return;
    if (isOpen()) history.replaceState(history.state, '', '#' + id);
    else history.pushState({ card: true }, '', '#' + id);
    showModal(id);
  };
  window.openFramework = openModal;

  const closeModal = () => {
    if (history.state && history.state.card) { history.back(); return; }
    hideModal();
    if (/^#\d+$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  };

  // strategy.airoasting.com/#11 처럼 카드 번호 해시로 들어오면 그 카드를 연다(/strategy 스킬의 카드 링크).
  const syncFromHash = () => {
    const m = location.hash.match(/^#(\d{1,3})$/);
    if (m && fw(Number(m[1]))) showModal(Number(m[1]));
    else hideModal();
  };

  const bindDeepLink = () => {
    window.addEventListener('popstate', syncFromHash);
    syncFromHash();
  };

  const bindModal = () => {
    el.modal.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeModal));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && isOpen()) closeModal();
    });
  };
  const bindSearch = () => {
    bindSearchBox(el.search, document.getElementById('search-results'));
    bindSearchBox(document.getElementById('mobile-search'), document.getElementById('mobile-search-results'));
  };

  /* ----- Tooltip ----- */
  const tooltip = (() => {
    const node = document.createElement('div');
    node.className = 'fw-tooltip';
    node.setAttribute('role', 'tooltip');
    document.body.appendChild(node);

    let visible = false;
    const show = (html) => {
      node.innerHTML = html;
      node.classList.add('visible');
      visible = true;
    };
    const hide = () => {
      node.classList.remove('visible');
      node.style.transform = 'translate(-9999px, -9999px)';
      visible = false;
    };
    const move = (x, y) => {
      const pad = 16;
      const tw = node.offsetWidth || 240;
      const th = node.offsetHeight || 60;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let nx = x + pad;
      let ny = y + pad;
      if (nx + tw > vw - 8) nx = x - tw - pad;
      if (ny + th > vh - 8) ny = y - th - pad;
      // 뷰포트 밖으로 나가지 않도록 양끝 클램프 (모바일 좁은 화면 대응)
      nx = Math.max(8, Math.min(nx, vw - tw - 8));
      ny = Math.max(8, Math.min(ny, vh - th - 8));
      node.style.transform = `translate(${nx}px, ${ny}px)`;
    };

    // 휴대폰에서 전체 그림을 보는 동안에는 누르면 확대되므로 설명을 띄우지 않는다
    const muted = (tgt) => { const v = tgt.closest('.viz.is-fit'), bar = v && v.querySelector('.viz-bar'); return !!(bar && bar.offsetWidth); };
    const tipHTML = (tgt) => {
      const title = tgt.dataset.tipTitle || '';
      const body = tgt.dataset.tip || '';
      const sub  = tgt.dataset.tipSub || '';
      return (title ? `<strong>${title}</strong>` : '') + body + (sub ? `<em>${sub}</em>` : '');
    };
    document.addEventListener('mouseover', (e) => {
      const tgt = e.target.closest && e.target.closest('[data-tip]');
      if (!tgt || muted(tgt)) return;
      show(tipHTML(tgt));
      move(e.clientX, e.clientY);
    });
    // 키보드 포커스로도 툴팁 표시 (접근성)
    document.addEventListener('focusin', (e) => {
      const tgt = e.target.closest && e.target.closest('[data-tip]');
      if (!tgt || muted(tgt)) return;
      show(tipHTML(tgt));
      const r = tgt.getBoundingClientRect();
      move(r.left + r.width / 2, r.top + r.height / 2);
    });
    document.addEventListener('focusout', (e) => {
      const tgt = e.target.closest && e.target.closest('[data-tip]');
      if (tgt) hide();
    });
    // 터치(탭)로도 툴팁을 표시한다(모바일 대응)
    document.addEventListener('click', (e) => {
      const tgt = e.target.closest && e.target.closest('[data-tip]');
      if (tgt) {
        show(tipHTML(tgt));
        const r = tgt.getBoundingClientRect();
        move(r.left + r.width / 2, r.top + r.height / 2);
      } else {
        hide();
      }
    });
    document.addEventListener('mousemove', (e) => {
      if (!visible) return;
      move(e.clientX, e.clientY);
    });
    document.addEventListener('mouseout', (e) => {
      const tgt = e.target.closest && e.target.closest('[data-tip]');
      if (!tgt) return;
      const next = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-tip]');
      if (next === tgt) return;
      hide();
    });
    // 그림을 옆으로 밀거나 창을 넘기면 닫는다(안쪽 스크롤은 위로 전달되지 않아 capture로 받는다)
    document.addEventListener('scroll', (e) => { if (e.target === document || e.target === el.modal || e.target.classList.contains('viz-scroll')) hide(); }, { passive: true, capture: true });
    return { show, hide, move };
  })();

  const closeMobileMenu = () => {
    const menu = document.getElementById('mobile-menu');
    const btn  = document.getElementById('hamburger');
    if (!menu) return;
    menu.setAttribute('aria-hidden', 'true');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  };

  const initMobileMenu = () => {
    const btn  = document.getElementById('hamburger');
    const menu = document.getElementById('mobile-menu');
    if (!btn || !menu) return;

    btn.addEventListener('click', () => {
      const open = menu.getAttribute('aria-hidden') === 'false';
      menu.setAttribute('aria-hidden', open ? 'true' : 'false');
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
    });

    document.addEventListener('click', e => {
      if (!menu.contains(e.target) && !btn.contains(e.target)) {
        closeMobileMenu();
      }
    });
  };

  const bindFooterLinks = () => {
    document.querySelectorAll('[data-scroll-cat]').forEach(a => {
      a.addEventListener('click', e => {
        e.preventDefault();
        clearSearch();
        if (state.sort !== 'default') setSort('default');
        const target = document.getElementById('cat-' + a.dataset.scrollCat);
        if (target) smoothScrollTo(target, scrollOffset());
      });
    });
  };

  const init = () => {
    if (!state.data) {
      el.gallery.innerHTML = '<p style="padding:24px;color:#c00">데이터가 로드되지 않았습니다.</p>';
      return;
    }
    renderChips();
    prepareThumbs();
    renderGallery();
    initScrollSpy();
    bindModal();
    bindSearch();
    bindSort();
    bindHeroDemo();
    bindFooterLinks();
    initMobileMenu();
    bindDeepLink();
  };

  init();
})();
