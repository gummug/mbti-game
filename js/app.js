/* 화면과 메뉴. file://에서는 index.html 안에서 이동해 브라우저 저장소를 공유합니다. */
"use strict";

(() => {
  const D = window.GameGuideData;
  const G = window.GameGuide;
  const app = document.querySelector("#main");
  const isSub = document.body.dataset.folder === "sub";
  const base = isSub ? "../" : "./";
  const localFile = location.protocol === "file:";
  const menus = {home:"홈",quiz:"검사하기",result:"내 결과",compare:"회차 비교",references:"참고문헌"};
  // Slack에서 현재 대표 이미지가 표시된 공유 주소의 버전입니다.
  const sharePreviewVersion = "2";
  let lastRun = null;

  const escape = value => String(value ?? "").replace(/[&<>"']/g,char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
  const date = value => new Intl.DateTimeFormat("ko-KR",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value));
  function link(page, id) {
    const params = id ? "?id=" + encodeURIComponent(id) : "";
    if (localFile) return (isSub ? "../index.html" : "") + "#" + page + params;
    return (page === "home" ? base : base + "sub/" + page + ".html") + params;
  }
  function external(url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === "https:" && ["store.steampowered.com","www.rocketleague.com"].includes(parsed.hostname)) return escape(parsed.href);
    } catch { /* 이전 회차의 링크가 깨졌다면 상품 링크만 숨깁니다. */ }
    return "";
  }
  const button = (page,label,kind="primary",id) => '<a class="button '+kind+'" href="'+link(page,id)+'">'+label+'</a>';
  const pill = value => '<span class="pill">'+escape(value)+'</span>';
  const title = (label,sub) => '<div class="page-title"><h1 tabindex="-1">'+label+'</h1><p>'+sub+'</p></div>';
  const warning = () => localFile
    ? '<p class="small-note">파일에서 바로 열었어요. 이 브라우저가 파일의 저장을 제한하면 로컬 웹 서버에서 열어 주세요.</p>' : "";
  const saveWarning = () => '<p class="notice" role="status">이 브라우저에 저장할 수 없어요. 화면을 벗어나면 기록이 사라질 수 있습니다.</p>';
  const empty = (heading,body) => '<section class="panel empty"><h2>'+heading+'</h2><p>'+body+'</p>'+button("quiz","검사하기")+'</section>';

  function frame(page) {
    // Public page titles live in each HTML head. The local file updates its title as menus change.
    if (localFile) document.title = menus[page] + " | 플레이 나침반";
    document.querySelector("#site-header").innerHTML =
      '<div class="wrap header-inner"><a class="brand" href="'+link("home")+'"><span class="brand-mark" aria-hidden="true"><i></i></span>플레이 나침반</a>'+
      '<nav aria-label="주 메뉴">'+Object.entries(menus).map(([name,label]) =>
      '<a href="'+link(name)+'"'+(name===page?' aria-current="page"':'')+'>'+label+'</a>').join("")+
      '</nav></div>';
    document.querySelector("#site-footer").innerHTML = '<div class="wrap footer-inner"><span>플레이 나침반</span><p>상담 대화를 여는 성향·게임 취향 탐색</p></div>';
  }

  function bindShareLink() {
    const copy = document.querySelector("#copy-share-link");
    if (!copy) return;
    const status = document.querySelector("#share-status");
    const manual = document.querySelector("#share-manual");
    // 주소가 바뀌면 홈 HTML의 canonical을 수정합니다.
    const shareUrl = new URL(document.querySelector('link[rel="canonical"]')?.href || location.href);
    shareUrl.searchParams.set("preview",sharePreviewVersion);
    shareUrl.hash = "";
    copy.addEventListener("click",async() => {
      try {
        await navigator.clipboard.writeText(shareUrl.href);
        manual.hidden = true;
        status.textContent = "공유 링크를 복사했어요.";
      } catch {
        const field = manual.querySelector("input");
        field.value = shareUrl.href;
        manual.hidden = false;
        status.textContent = "주소를 선택했어요. 직접 복사해 주세요.";
        field.focus();
        field.select();
      }
    });
  }

  function home() {
    const state = G.read();
    return '<section class="hero"><div class="hero-copy"><p class="eyebrow">직업 상담 · 과정 교육</p>'+
      '<h1 tabindex="-1">나에게 맞는 게임,<br>어떤 재미를 찾나요?</h1>'+
      '<p class="hero-lede">MBTI의 네 가지 선호를 살펴보고, 게임에서 좋아하는 순간을 골라 보세요. 답변에 맞는 장르와 게임을 추천하고 상담에서 나눌 질문도 알려 드려요.</p>'+
      '<div class="actions">'+button("quiz",state.draft?"이어서 검사하기":"검사 시작하기")+
      button(state.runs.length?"result":"compare",state.runs.length?"최근 결과 보기":"회차 비교","secondary")+
      (!localFile?'<button class="button secondary" id="copy-share-link" type="button">공유 링크 복사</button>':'')+
      '</div>'+
      (!localFile?'<p class="share-status" id="share-status" role="status"></p>'+
      '<div class="share-manual" id="share-manual" hidden><label for="share-address">공유 주소</label><input id="share-address" type="url" readonly></div>':'')+
      '<p class="hero-meta"><span>30문항</span><span>약 5분</span><span>이 브라우저에 저장</span></p></div>'+
      '<figure class="hero-image"><img width="1536" height="1024" src="'+base+'img/board.jpg" alt="나무와 다리, 주사위가 놓인 초록빛 보드게임 지도"></figure></section>'+
      '<section class="how"><h2>검사에서 결과까지</h2><div class="how-grid">'+[
        ["01","성향 살펴보기","일상에서 어떤 쪽이 더 편한지 24문항에 답해요."],
        ["02","게임 취향 고르기","탐험, 계획, 협동처럼 게임에서 즐기는 상황을 골라요."],
        ["03","결과 비교하기","다시 검사한 뒤 두 회차의 답변과 추천을 나란히 봐요."]
      ].map(([number,heading,body])=>'<article class="how-item"><span aria-hidden="true">'+number+'</span><div><h3>'+heading+'</h3><p>'+body+'</p></div></article>').join("")+'</div></section>'+
      '<p class="small-note">검사 문항은 상담 활동용으로 만들었습니다. 결과는 직업이나 과정의 적합도를 판정하는 용도로 사용할 수 없어요.</p>'+warning()+(!G.canPersist()?saveWarning():"");
  }

  function quiz() {
    const saved = G.read().draft;
    let draft = saved?.version === D.version ? saved : {id:G.newId(),version:D.version,step:0,answers:{}};
    function show(focusTarget) {
      const questions = G.getQuestions(draft.answers);
      const i = Math.max(0, Math.min(draft.step,questions.length-1));
      const q = questions[i];
      if (!q) {
        draft.step = D.personality.length;
        return show(focusTarget);
      }
      const options = q.options?.map(option => option[0]) ?? D.scale;
      const stepLabel = i < D.personality.length ? "성향 문항" : "게임 취향 문항";
      app.innerHTML = '<section class="quiz-layout"><aside class="quiz-side"><p class="eyebrow">플레이 나침반 검사</p>'+
        '<h1 tabindex="-1">평소의 나를<br>떠올려 보세요.</h1><p>지금 나에게 가장 가까운 답을 하나 고르세요.</p>'+
        '<div class="quiz-stages"><span class="'+(i < D.personality.length?'current':'')+'">성향 살펴보기</span><span class="'+(i >= D.personality.length?'current':'')+'">게임 취향 고르기</span></div>'+
        (saved ? '<button class="text-button" id="restart" type="button">작성 중인 검사 처음부터</button>' : '')+'</aside>'+
        '<div class="panel quiz-panel"><div class="progress-copy"><span>'+stepLabel+'</span><strong>'+(i+1)+' / '+questions.length+'</strong></div>'+
        '<progress max="'+questions.length+'" value="'+(i+1)+'" aria-label="현재 문항"></progress>'+
        '<form id="question-form"><fieldset><legend tabindex="-1" id="question-title">'+escape(q.text)+'</legend>'+
        options.map((option,index) => '<label class="choice"><input type="radio" name="answer" value="'+index+'"'+
          (draft.answers[q.id]===index?' checked':'')+' required><span>'+escape(option)+'</span></label>').join("")+
        '</fieldset><div class="actions quiz-actions"><button class="button secondary" id="prev" type="button"'+(i===0?" disabled":"")+
        '>이전</button><button class="button primary" type="submit">'+(i===questions.length-1?"결과 보기":"다음 문항")+
        '</button></div></form><div id="storage-note">'+(!G.canPersist()?saveWarning():"")+'</div></div></section>';

      const form = document.querySelector("#question-form");
      function setAnswer(value) {
        if (q.id === "g1" && value !== draft.answers.g1) {
          for (const question of Object.values(D.branches)) delete draft.answers[question.id];
        }
        draft.answers[q.id] = value;
        if (!G.saveDraft(draft)) document.querySelector("#storage-note").innerHTML = saveWarning();
      }
      form.addEventListener("change",event => setAnswer(Number(event.target.value)));
      form.addEventListener("submit",event => {
        event.preventDefault();
        const chosen = form.querySelector("[name=answer]:checked");
        if (!chosen) return;
        setAnswer(Number(chosen.value));
        if (i < questions.length-1) {
          draft.step = i+1;
          G.saveDraft(draft);
          show(true);
          return;
        }
        const completion = G.complete(draft);
        if (!completion) {
          draft.step = Math.max(0,G.getQuestions(draft.answers).findIndex(item => !item || draft.answers[item.id] === undefined));
          G.saveDraft(draft);
          show(true);
        } else if (!completion.saved) {
          lastRun = completion.run;
          frame("result");
          app.innerHTML = result(completion.run.id);
          app.querySelector("h1")?.focus();
        } else {
          location.assign(link("result",completion.run.id));
        }
      });
      document.querySelector("#prev").addEventListener("click",() => {
        draft.step = i-1;
        G.saveDraft(draft);
        show(true);
      });
      document.querySelector("#restart")?.addEventListener("click",() => {
        if (!confirm("작성 중인 답변을 지우고 처음부터 시작할까요?")) return;
        draft = {id:G.newId(),version:D.version,step:0,answers:{}};
        G.saveDraft(draft);
        show(true);
      });
      if (focusTarget) document.querySelector("#question-title").focus();
    }
    show(false);
  }

  function axesView(axes) {
    return '<div class="axes">'+Object.entries(D.axes).map(([key,value]) => {
      const right = Math.max(0,Math.min(100,Number(axes[key])||0));
      return '<div class="axis"><div class="axis-label"><span><b>'+key[0]+'</b> '+value.left+'</span><span><b>'+key[1]+'</b> '+value.right+'</span></div>'+
        '<div class="axis-track" aria-label="'+key[0]+' '+(100-right)+'점, '+key[1]+' '+right+'점" role="img"><span style="--mark:'+right+'%"></span></div>'+
        '<div class="axis-numbers" aria-hidden="true"><span>'+(100-right)+'</span><span>'+right+'</span></div></div>';
    }).join("")+'</div>';
  }

  function result(id) {
    const state = G.read();
    const run = id ? state.runs.find(item=>item.id===id) || (lastRun?.id===id ? lastRun : null) : state.runs.at(-1);
    if (!run) return title("내 결과","이 브라우저에서 완료한 검사 결과를 확인해요.")+
      (id?'<section class="panel empty"><h2>이 회차를 찾을 수 없어요.</h2><p>지워진 기록이거나 다른 브라우저에서 만든 기록일 수 있어요.</p>'+button("result","최근 결과 보기","secondary")+'</section>':
      empty("아직 완료한 검사가 없어요.","검사를 마치면 성향과 추천 게임이 여기에 표시됩니다."));
    return '<section class="results-top"><div class="page-title"><p class="eyebrow">'+run.number+'회차 · '+date(run.completedAt)+'</p>'+
      '<h1 tabindex="-1">내 성향과 게임 취향</h1><p>오늘 고른 답을 바탕으로 정리한 결과예요.</p></div>'+
      '<div class="actions">'+button("compare","회차 비교","secondary")+button("quiz","다시 검사하기")+'</div></section>'+
      (!G.canPersist()?saveWarning():"")+
      '<section class="panel result-overview"><div class="type-card"><p>네 가지 성향</p><strong class="type-code">'+escape(run.type)+'</strong>'+
      '<p>'+ (run.type.includes("X")?'X는 두 방향의 점수가 같은 지표예요.':'점수가 비슷한 지표는 상황에 따라 다르게 느껴질 수 있어요.')+'</p>'+
      '<div class="pills">'+run.topTags.map(key=>pill(D.tags[key] || key)).join("")+'</div></div>'+
      '<div class="axis-panel">'+axesView(run.axes)+'</div></section>'+
      '<section class="result-section"><div class="section-heading"><h2>추천 장르</h2><p>게임에서 고른 특징과 플레이 방식이 가까운 순서예요.</p></div>'+
      '<div class="three-grid">'+run.genres.map((genre,i)=>'<article class="panel genre-card"><span class="rank" aria-label="'+(i+1)+'위">'+String(i+1).padStart(2,"0")+
      '</span><div><h3>'+escape(genre)+'</h3><p>'+escape(D.genreInfo[genre])+'</p></div></article>').join("")+'</div></section>'+
      '<section class="result-section"><div class="section-heading"><h2>추천 게임</h2><p>선택한 플레이 방식 · '+escape(D.modes[run.mode])+'</p></div>'+
      (run.recommendations.length?'<div class="game-grid">'+run.recommendations.map(game=>'<article class="panel game-card"><div class="pills">'+pill(game.genre)+
      game.modes.map(mode=>pill(D.modes[mode])).join("")+'</div><h3>'+escape(game.title)+'</h3>'+
      '<p><b>맞는 이유</b> '+escape((game.reasonsText??game.reasons.map(key=>D.tags[key])).join(" · "))+'</p><p><b>플레이 전에</b> '+escape(game.note)+'</p>'+
      (external(game.url)?'<a class="store-link" href="'+external(game.url)+'" target="_blank" rel="noopener noreferrer">공식 게임 정보 <span aria-hidden="true">↗</span></a>':'')+'</article>').join("")+'</div>':
      '<p class="notice">고른 조건에 가까운 게임이 등록 목록에 없어요.</p>')+'</section>'+
      '<section class="talk panel"><h2>상담에서 나눌 질문</h2><ul>'+D.prompts.map(prompt=>'<li>'+escape(prompt)+'</li>').join("")+'</ul></section>';
  }

  function compare() {
    const runs = G.read().runs.slice().reverse();
    const cover = '<section class="compare-intro">'+title("회차별 결과 비교","두 회차를 골라 성향, 게임 답변, 추천 목록을 나란히 살펴보세요.")+
      '<img src="'+base+'img/compare.jpg" width="1536" height="1024" alt=""></section>';
    function records() {
      return '<section class="panel records"><div class="section-heading"><h2>저장된 기록</h2><p>이 사이트를 연 브라우저 한 곳에 저장돼요.</p></div>'+
        '<ul>'+runs.map(run=>'<li><a href="'+link("result",run.id)+'"><strong>'+run.number+'회차 · '+escape(run.type)+'</strong><span>'+date(run.completedAt)+'</span></a>'+
        '<button class="text-button danger" data-delete="'+escape(run.id)+'" type="button" aria-label="'+run.number+'회차 삭제">삭제</button></li>').join("")+'</ul>'+
        '<button class="text-button danger" id="delete-all" type="button">모든 회차와 작성 중인 답변 삭제</button></section>';
    }
    function renderTable(left,right) {
      const target = document.querySelector("#comparison");
      if (left.id === right.id) {
        target.innerHTML = '<p class="notice">서로 다른 회차를 선택하세요.</p>';
        return;
      }
      const label = right.number >= left.number ? "앞 회차 → 뒤 회차" : "선택한 왼쪽 → 오른쪽";
      const axesRows = Object.keys(D.axes).map(axis=>[
        axis[0]+" / "+axis[1],
        (100-left.axes[axis])+" / "+left.axes[axis],
        (100-right.axes[axis])+" / "+right.axes[axis]
      ]);
      const shared = left.recommendations.filter(game=>right.recommendations.some(item=>item.id===game.id));
      const choices = Array.from(new Set([...left.choices,...right.choices].map(choice=>choice.id))).map(choiceId=>{
        const a = left.choices.find(choice=>choice.id===choiceId);
        const b = right.choices.find(choice=>choice.id===choiceId);
        return [(a??b).question,a?.label??"이 회차에는 문항 없음",b?.label??"이 회차에는 문항 없음"];
      });
      const rows = [
        ["성향 결과",left.type,right.type],...axesRows,
        ["추천 장르",left.genres.join(" · ") || "없음",right.genres.join(" · ") || "없음"],
        ["추천 게임",left.recommendations.map(g=>g.title).join(" · ") || "없음",right.recommendations.map(g=>g.title).join(" · ") || "없음"],...choices
      ];
      target.innerHTML = '<p class="small-note">'+label+' · 공통 추천 '+(shared.length?escape(shared.map(g=>g.title).join(" · ")):"없음")+'</p>'+
      (left.version!==right.version?'<p class="notice">검사 버전이 달라 문항과 추천 기준이 다를 수 있어요.</p>':'')+
      '<table><caption class="sr-only">선택한 두 회차 비교</caption><thead><tr><th scope="col">항목</th><th scope="col">'+left.number+
      '회차</th><th scope="col">'+right.number+'회차</th></tr></thead><tbody>'+
      rows.map(([key,a,b])=>'<tr><th scope="row">'+escape(key)+'</th><td>'+escape(a)+'</td><td>'+escape(b)+'</td></tr>').join("")+'</tbody></table>';
    }

    if (!runs.length) app.innerHTML = cover+empty("저장된 회차가 없어요.","같은 브라우저에서 검사 두 번을 마치면 서로 비교할 수 있어요.")+
      (G.read().draft?'<p><button class="text-button danger" id="delete-all" type="button">작성 중인 답변 삭제</button></p>':'');
    else if (runs.length===1) app.innerHTML = cover+empty("비교할 회차가 한 번 더 필요해요.","두 번째 검사를 마치면 두 기록을 나란히 볼 수 있어요.")+records();
    else {
      const options = index => runs.map((run,i)=>'<option value="'+i+'"'+(index===i?' selected':'')+'>'+run.number+'회차 · '+date(run.completedAt)+'</option>').join("");
      app.innerHTML = cover+'<section class="panel compare-panel"><div class="compare-select"><label>왼쪽 회차<select id="left">'+options(1)+'</select></label>'+
        '<label>오른쪽 회차<select id="right">'+options(0)+'</select></label></div><div id="comparison" aria-live="polite"></div></section>'+records();
      const left = document.querySelector("#left");
      const right = document.querySelector("#right");
      const refresh = () => renderTable(runs[Number(left.value)],runs[Number(right.value)]);
      left.addEventListener("change",refresh);
      right.addEventListener("change",refresh);
      refresh();
    }
    const feedback = message => {
      const notice = document.createElement("p");
      notice.className = "notice";
      notice.setAttribute("role","status");
      notice.textContent = message;
      app.querySelector(".compare-intro").after(notice);
      app.querySelector("h1").focus();
    };
    app.querySelectorAll("[data-delete]").forEach(control=>control.addEventListener("click",()=>{
      if (!confirm("이 회차를 이 브라우저에서 삭제할까요?")) return;
      const saved = G.deleteRun(control.dataset.delete);
      compare();
      feedback(saved?"선택한 회차를 삭제했어요.":"이 브라우저의 저장 설정을 확인해 주세요.");
    }));
    app.querySelector("#delete-all")?.addEventListener("click",()=>{
      if (!confirm("모든 검사 기록과 작성 중인 답변을 이 브라우저에서 삭제할까요?")) return;
      const saved = G.reset();
      lastRun = null;
      compare();
      feedback(saved?"이 브라우저의 기록을 모두 지웠어요.":"이 브라우저의 저장 설정을 확인해 주세요.");
    });
  }

  function references() {
    return title("참고문헌과 개발 내역","검사에 참고한 자료와 추천 기준을 확인할 수 있어요.")+
      '<div class="reference-grid"><section class="panel reference-card"><h2>성향 문항과 상담 원칙</h2>'+
      '<p>Myers &amp; Briggs Foundation이 설명하는 E/I, S/N, T/F, J/P 네 지표를 참고했습니다. 24개 문항은 상담 활동에 맞게 새로 썼습니다. 두 방향을 각각 세 번 묻고, 응답을 5단계로 받아 방향을 맞춰 더합니다. 동점은 X로 표시합니다.</p>'+
      '<p>이 검사는 공식 MBTI 진단 도구와 별개로 만들었으며 측정 타당도를 검증하지 않았습니다. 학생이 자신의 답을 설명하는 대화 자료로 쓰고 직업, 수강 과정, 선발 여부를 결과만으로 정하지 않습니다.</p>'+
      '<ul><li><a href="https://www.myersbriggs.org/my-mbti-personality-type/the-mbti-preferences/">Myers &amp; Briggs Foundation · The Preferences</a></li>'+
      '<li><a href="https://www.myersbriggs.org/using-type-as-a-professional/mbti-code-of-ethics/">Myers &amp; Briggs Foundation · Code of Ethics</a></li></ul></section>'+
      '<section class="panel reference-card"><h2>장르와 게임 추천 기준</h2><p>공통 게임 문항 네 개, 첫 답에 따라 고르는 심화 문항 한 개, 플레이 방식 문항 한 개를 사용합니다. 등록 게임 중 혼자·협동·경쟁 조건에 맞는 게임을 먼저 고릅니다. 답변과 겹치는 특징의 가중치로 순위를 매기고, 성향 지표의 연결은 최대 0.08점만 더합니다.</p>'+
      '<p>성향과 장르의 연결은 제작자가 정한 가설입니다. 장르와 게임 특징은 공식 소개를 보고 이 사이트의 기준에 맞춰 분류했습니다.</p>'+
      '<details><summary>게임 '+D.games.length+'종의 공식 소개 보기</summary><ul>'+
      D.games.map(game=>'<li><a href="'+external(game.url)+'">'+escape(game.title)+'</a></li>').join("")+'</ul></details></section>'+
      '<section class="panel reference-card"><h2>기록 저장과 운영</h2><p>완료 회차와 작성 중인 답변은 브라우저의 localStorage에 저장합니다. 같은 기기에서도 브라우저, 브라우저 프로필, 사이트 주소가 달라지면 기존 기록을 불러오려면 원래 환경으로 돌아가야 합니다. 여러 학생이 같은 브라우저를 쓰는 경우에는 학생을 바꾸기 전에 회차 비교 화면에서 기록을 삭제해 주세요.</p>'+
      '<ul><li><a href="https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage">MDN · Window.localStorage</a></li>'+
      '<li><a href="https://supabase.com/docs/guides/database/postgres/row-level-security">Supabase · Row Level Security</a></li>'+
      '<li><a href="https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site">GitHub Docs · GitHub Pages 게시 소스 설정</a></li></ul></section>'+
      '<section class="panel reference-card"><h2>개발 내역과 디자인 자료</h2><p>버전 '+D.version+'에서 30문항 검사, 장르·게임 추천, 로컬 회차 비교, 상담 질문을 만들었습니다. Supabase용 스키마는 소스의 sql 폴더에 준비했습니다.</p>'+
      '<p>보드게임 지도와 비교 화면 삽화는 이 사이트용으로 이미지 생성 도구로 만들었습니다. 나눔고딕은 SIL Open Font License 1.1로 제공하며, 라이선스 원문은 fonts 폴더에 담았습니다.</p>'+
      '<ul><li><a href="https://github.com/google/fonts/tree/main/ofl/nanumgothic">Google Fonts · Nanum Gothic 및 OFL 라이선스</a></li></ul></section></div>';
  }

  function render(focus) {
    const [pageFromHash,query] = location.hash.slice(1).split("?");
    const page = localFile && Object.hasOwn(menus,pageFromHash) ? pageFromHash : document.body.dataset.page;
    const params = new URLSearchParams(localFile ? query : location.search);
    frame(page);
    if (page==="quiz") quiz();
    else if (page==="compare") compare();
    else {
      app.innerHTML = page==="result" ? result(params.get("id")) : page==="references" ? references() : home();
      if (page==="home") bindShareLink();
    }
    if (focus) {
      scrollTo(0,0);
      app.querySelector(page==="quiz"?"legend":"h1")?.focus({preventScroll:true});
    }
  }

  document.querySelector(".skip-link").addEventListener("click",event => {
    event.preventDefault();
    app.focus();
  });

  if (localFile && isSub) {
    location.replace(link(document.body.dataset.page,new URLSearchParams(location.search).get("id")));
  } else {
    render(false);
    if (localFile) window.addEventListener("hashchange",event => {
      if (new URL(event.newURL).hash !== "#main") render(true);
    });
  }
})();

