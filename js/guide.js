/* 채점, 게임 추천, localStorage 읽기·쓰기. 화면 코드와 분리했습니다. */
"use strict";

window.GameGuide = (() => {
  const data = window.GameGuideData;
  const key = "play-compass.v1";
  const blank = () => ({schema:1, runs:[], draft:null, nextNumber:1});
  let temporary = blank();
  let storageAvailable = true;

  function read() {
    if (!storageAvailable) return temporary;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return blank();
      const state = JSON.parse(raw);
      if (state?.schema !== 1 || !Array.isArray(state.runs) || !Number.isSafeInteger(state.nextNumber)) {
        throw new Error("Unsupported storage state");
      }
      temporary = state;
      return state;
    } catch {
      storageAvailable = false;
      return temporary;
    }
  }

  function write(state) {
    temporary = state;
    if (!storageAvailable) return false;
    try {
      localStorage.setItem(key, JSON.stringify(state));
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  }

  function newId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    return Array.from(bytes, (byte,index) => ([4,6,8,10].includes(index) ? "-" : "") + byte.toString(16).padStart(2,"0")).join("");
  }

  function getQuestions(answers) {
    const branch = data.branches[data.common[0].options[answers.g1]?.[2]] ?? null;
    return [...data.personality, ...data.common, branch, data.mode];
  }

  function evaluate(answers) {
    const questions = getQuestions(answers);
    if (questions.some(question => !question || !Number.isInteger(answers[question.id]) ||
      answers[question.id] < 0 || answers[question.id] >= (question.options?.length ?? data.scale.length))) return null;
    const axes = {};
    let type = "";
    for (const axis of Object.keys(data.axes)) {
      const bank = data.personality.filter(item => item.axis === axis);
      const position = bank.reduce((sum,item) => sum + (answers[item.id] - 2) * (item.lean === axis[1] ? 1 : -1),0);
      axes[axis] = Math.round(50 + 50 * position / (bank.length * 2));
      // 한 축에서 두 방향이 같은 점수면 어느 쪽인지 정하지 않습니다.
      type += position === 0 ? "X" : axis[position > 0 ? 1 : 0];
    }

    const gameQuestions = questions.slice(data.personality.length);
    const preference = {};
    const choices = gameQuestions.map(item => {
      const [label, weights] = item.options[answers[item.id]];
      for (const [tag, value] of Object.entries(weights)) preference[tag] = (preference[tag] ?? 0) + value;
      return {id:item.id, question:item.text, label};
    });
    const matchMode = data.mode.options[answers.gm][2];
    const total = Object.values(preference).reduce((sum,weight) => sum + weight,0) || 1;
    const sortByWeight = (a,b) => preference[b] - preference[a];
    const bias = Array.from(type).map(letter => data.mbtiTags[letter]).filter(Boolean);

    const scored = data.games.filter(game => matchMode === "any" || game.modes.includes(matchMode)).map(game => {
      const features = new Set([...game.features, ...game.modes]);
      const reasons = Object.keys(preference).filter(tag => features.has(tag)).sort(sortByWeight);
      const direct = reasons.reduce((sum, tag) => sum + preference[tag],0) / total;
      const bonus = bias.reduce((sum,tags) => sum + Number(tags.some(tag => features.has(tag))),0) / 4;
      // 유형은 직접 고른 특징이 있는 게임에만 최대 0.08점을 보탭니다.
      return {...game, direct, score:direct + (direct > 0 ? 0.08 * bonus : 0), reasons:reasons.slice(0,3)};
    }).sort((a,b) => b.score - a.score || b.direct - a.direct || a.id.localeCompare(b.id,"en"));

    const matched = scored.filter(game => game.direct > 0);
    const genres = Array.from(new Set(matched.map(game => game.genre))).slice(0,3);
    return {type,axes,mode:matchMode,choices,genres,topTags:Object.keys(preference).sort(sortByWeight).slice(0,4),
      recommendations:matched.slice(0,4).map(({id,title,genre,modes,note,url,reasons}) =>
        ({id,title,genre,modes,note,url,reasons,reasonsText:reasons.map(tag => data.tags[tag])}))};
  }

  function complete(draft) {
    const result = evaluate(draft.answers);
    if (!result) return null;
    const state = read();
    const existing = state.runs.find(run => run.id === draft.id);
    if (existing) return {run:existing, saved:storageAvailable};
    const run = {...result,id:draft.id,number:state.nextNumber,completedAt:new Date().toISOString(),version:data.version};
    return {run,saved:write({...state, runs:[...state.runs,run], nextNumber:state.nextNumber+1,draft:null})};
  }

  function saveDraft(draft) { return write({...read(),draft}); }
  function deleteRun(id) {
    const state = read();
    return write({...state,runs:state.runs.filter(run => run.id !== id)});
  }

  return {read, saveDraft, complete, deleteRun, getQuestions, evaluate, newId,
    reset:() => write(blank()), canPersist:() => storageAvailable};
})();
