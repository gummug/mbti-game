/* 상담용 질문과 게임 목록. 질문 ID와 게임 키는 저장된 회차와 연결됩니다. */
"use strict";

window.GameGuideData = (() => {
  const version = "1.0.0";
  const axes = {
    EI: { left: "밖에서 힘을 얻는 편", right: "혼자 힘을 되찾는 편" },
    SN: { left: "구체적인 단서부터", right: "가능성과 의미부터" },
    TF: { left: "기준과 근거를 먼저", right: "사람과 맥락을 먼저" },
    JP: { left: "정리하고 계획하기", right: "열어 두고 조정하기" }
  };

  // 순서를 섞고 한 지표에서 양쪽 방향을 각각 세 번 묻습니다.
  const personality = [
    ["ei1","EI","E","새로운 모둠에 들어가면 먼저 말을 걸어 분위기를 알아보는 편이에요."],
    ["sn1","SN","S","새 기술을 배울 때 실제로 따라 해 볼 수 있는 예시부터 보고 싶어요."],
    ["tf1","TF","F","의견이 갈리면 각자에게 이 결정이 어떤 의미인지 먼저 듣고 싶어요."],
    ["jp1","JP","J","기간이 긴 과제는 초반에 중간 마감일을 정해 두면 마음이 편해요."],
    ["ei2","EI","I","여럿이 어울린 뒤에는 잠깐 혼자 있어야 다시 힘이 나요."],
    ["sn2","SN","N","새로운 사례를 접하면 다른 상황에도 같은 원리가 통할지 먼저 떠올려요."],
    ["tf2","TF","T","두 안이 비슷하면 처음에 합의한 기준에 따라 결정하는 편이에요."],
    ["jp2","JP","P","시간에 여유가 있는 날은 그날 마음이 가는 대로 움직이는 편이 좋아요."],
    ["ei3","EI","I","복잡한 주제로 이야기하기 전에는 먼저 제 생각을 혼자 정리하고 싶어요."],
    ["sn3","SN","S","처음 가는 장소를 안내받을 때 눈에 띄는 건물이나 실제 위치가 기억에 남아요."],
    ["tf3","TF","F","피드백을 줄 때 상대가 어떤 상황에서 그 선택을 했는지 먼저 살펴요."],
    ["jp3","JP","J","선택지가 여러 개면 미리 결정해 두고 나머지 일에 집중하는 편이에요."],
    ["ei4","EI","E","생각이 잘 풀리지 않을 때 누군가와 말하다 보면 제 생각이 정리돼요."],
    ["sn4","SN","N","이야기를 들을 때 어떤 일이 있었는지 듣다 보면 전체 주제가 궁금해져요."],
    ["tf4","TF","T","친구가 해결책을 물어보면 각 방법이 가져올 결과부터 비교해요."],
    ["jp4","JP","P","여행할 때는 가 볼 곳을 몇 개 알아두고 실제 동선은 현장에서 정하는 편이에요."],
    ["ei5","EI","I","처음 만나는 사람이 많은 자리에서는 대화에 끼기 전에 분위기를 살펴요."],
    ["sn5","SN","S","일을 넘겨받으면 이전에 실제로 어떤 순서로 처리했는지부터 확인해요."],
    ["tf5","TF","F","모두에게 같은 규칙을 적용할 때 누군가의 상황을 고려해야 하는지 먼저 생각해요."],
    ["jp5","JP","J","할 일이 여러 개 있으면 순서를 정한 뒤 하나씩 끝내는 게 편해요."],
    ["ei6","EI","E","힘이 빠지는 날에는 친한 사람과 만나 이야기하면 기운이 나는 편이에요."],
    ["sn6","SN","N","새 프로젝트를 시작하면 아직 정해지지 않은 여러 방향을 상상하는 게 즐거워요."],
    ["tf6","TF","T","반대하기 어려운 의견이라도 근거가 맞지 않으면 그 부분을 짚고 넘어가요."],
    ["jp6","JP","P","새 정보가 들어올 수 있는 일은 가능한 선택지를 남겨 두고 싶어요."]
  ].map(([id, axis, lean, text]) => ({ id, axis, lean, text }));

  const scale = ["전혀 그렇지 않아요","별로 그렇지 않아요","상황에 따라 달라요","어느 정도 그래요","매우 그래요"];
  const tags = {
    action:"직접 조작하는 전투", precision:"정교한 조작", challenge:"실력으로 넘는 도전",
    explore:"발견과 탐험", story:"이야기와 인물", puzzle:"단서를 잇는 퍼즐",
    strategy:"수 싸움과 전술", turn:"생각할 시간이 있는 턴제", automate:"설비와 자동화",
    build:"만들기와 꾸미기", care:"기르기와 돌보기", calm:"느긋한 진행",
    retry:"새 조합으로 다시 도전", short:"짧게 끊어 하는 플레이", structure:"명확한 목표",
    free:"자유로운 진행", coop:"역할을 나누는 협동", pvp:"직접 겨루는 경쟁", solo:"혼자 하는 플레이"
  };
  const familyNames = { action:"전투", explore:"탐험", story:"이야기", strategy:"전략", life:"생활" };

  // 선택지는 [표시 문구, 태그 점수, 분기 또는 모드]로 편집합니다.
  const common = [
    { id:"g1", text:"새 게임에서 제일 먼저 해 보고 싶은 일은?", options:[
      ["움직임을 익혀 적을 쓰러뜨려요.",{action:3,precision:1},"action"],
      ["지도에 없는 길을 찾아가요.",{explore:3,free:1},"explore"],
      ["인물과 대화하며 어떤 일이 있었는지 알아봐요.",{story:3,puzzle:1},"story"],
      ["자원과 규칙을 보고 이길 방법을 짜요.",{strategy:3,automate:1},"strategy"],
      ["작은 공간을 꾸미거나 무언가를 길러요.",{build:2,care:2},"life"]
    ]},
    { id:"g2", text:"어느 순간에 게임을 한 번 더 켜고 싶어질까요?", options:[
      ["어제 놓친 타이밍을 오늘 맞혔을 때",{challenge:3,precision:2}],
      ["여러 장소의 단서가 하나로 이어졌을 때",{puzzle:3,explore:2}],
      ["제가 내린 선택 덕분에 인물의 이야기가 달라졌을 때",{story:3,free:1}],
      ["세운 계획이나 조합이 딱 맞아떨어졌을 때",{strategy:3,turn:1}],
      ["조금씩 손본 공간이 달라지는 게 보일 때",{build:3,care:2}]
    ]},
    { id:"g3", text:"한 판이 잘 풀리지 않으면 어떤 방식으로 이어가고 싶어요?", options:[
      ["같은 구간을 반복해서 제 실력으로 넘어가요.",{precision:2,challenge:3}],
      ["장비나 카드 조합을 바꿔서 다시 해 봐요.",{retry:3,strategy:2}],
      ["다른 길을 찾거나 풀 수 있는 일부터 해요.",{free:3,explore:2}],
      ["실패 부담이 작고 편하게 이어지는 흐름이 좋아요.",{calm:3,care:1}]
    ]},
    { id:"g4", text:"오늘 게임을 켠다면 어떤 리듬이 좋을까요?", options:[
      ["한두 판만 하고 가볍게 끝내고 싶어요.",{short:3}],
      ["시간을 넉넉히 잡고 한 세계를 깊게 보고 싶어요.",{explore:2,story:2}],
      ["목표를 정해 하나씩 마치고 싶어요.",{structure:3}],
      ["그날 끌리는 일을 하다가 쉬고 싶어요.",{calm:2,free:2}]
    ]}
  ];
  const branches = {
    action:{ id:"ga", text:"전투에서 어떤 손맛을 가장 좋아할 것 같아요?", options:[
      ["점프나 회피 타이밍을 딱 맞혀요.",{precision:3,challenge:2}],
      ["기술을 이어 쓰며 계속 공격해요.",{action:3,retry:2}],
      ["한 수씩 생각해 유리한 싸움을 만들어요.",{turn:3,strategy:2}]
    ]},
    explore:{ id:"ge", text:"낯선 곳을 탐험할 때 무엇이 가장 궁금해요?", options:[
      ["여기서 갈 수 있는 가장 먼 곳이 어디인지",{explore:3,free:2}],
      ["유적이나 흔적이 어떤 이야기로 이어지는지",{puzzle:3,story:2}],
      ["풍경을 둘러보다 뜻밖에 무엇을 만날지",{calm:3,explore:2}]
    ]},
    story:{ id:"gs", text:"이야기를 어떤 방식으로 만나고 싶어요?", options:[
      ["인물의 말과 물건을 살피며 사연을 알아가요.",{story:3,calm:2}],
      ["선택과 대화로 이야기의 흐름을 만들어요.",{story:3,free:2}],
      ["단서를 모아 사건의 전말을 추리해요.",{puzzle:3,story:2}]
    ]},
    strategy:{ id:"gt", text:"계획을 세울 때 가장 재미있는 것은?", options:[
      ["다음 한두 수를 읽어 승패를 뒤집어요.",{turn:3,strategy:2}],
      ["생산이 끊기지 않도록 시설을 연결해요.",{automate:3,build:2}],
      ["매번 다른 조건에서 쓸 만한 조합을 찾아요.",{retry:3,strategy:2}]
    ]},
    life:{ id:"gl", text:"내 공간이 생긴다면 무엇부터 하고 싶어요?", options:[
      ["물건을 그럴듯하게 배치하고 꾸며요.",{build:3,calm:2}],
      ["작물을 기르고 이웃을 만나요.",{care:3,story:2}],
      ["공간이나 마을을 조금씩 넓히고 개선해요.",{build:3,automate:2}]
    ]}
  };
  const mode = {id:"gm",text:"이번 추천에서 꼭 맞았으면 하는 플레이 방식은?",options:[
    ["혼자 하고 싶어요.",{solo:3},"solo"],
    ["친구와 힘을 맞추고 싶어요.",{coop:3},"coop"],
    ["다른 사람과 겨루고 싶어요.",{pvp:3},"pvp"],
    ["어떤 방식이든 괜찮아요.",{},"any"]
  ]};
  const modes = { solo:"혼자", coop:"협동", pvp:"경쟁", any:"모두 가능" };
  const genreInfo = {
    "생활 시뮬레이션":"농장이나 작은 공간을 가꾸며 일상을 이어가는 게임",
    "공간 꾸미기 퍼즐":"물건의 자리를 찾거나 타일을 이어 공간을 만드는 게임",
    "탐험 어드벤처":"낯선 장소를 돌아다니며 직접 단서와 길을 찾는 게임",
    "추리 퍼즐":"흩어진 단서가 무엇을 말하는지 생각해 보는 게임",
    "서사 어드벤처":"인물의 사연과 대화를 따라가며 이야기를 발견하는 게임",
    "턴제 전술":"차례마다 한 수를 고르고 그 결과를 확인하는 게임",
    "덱빌딩 로그라이크":"매번 다른 카드 조합으로 새 도전에 나서는 게임",
    "자동화 시뮬레이션":"생산 시설을 연결해 자원 흐름을 개선하는 게임",
    "액션 로그라이크":"직접 싸우면서 도전마다 다른 기술 조합을 익히는 게임",
    "정밀 플랫폼 액션":"이동과 점프 타이밍으로 장애물을 넘는 게임",
    "협동 액션":"친구와 역할을 맞춰 한 문제를 같이 푸는 게임",
    "공간 퍼즐":"주변 환경이나 이동 경로를 활용해 퍼즐을 푸는 게임",
    "팀 경쟁 액션":"조작을 익히고 다른 플레이어와 짧은 승부를 겨루는 게임",
    "기록 경쟁 레이싱":"주행을 반복하며 자신의 기록이나 순위를 높이는 게임"
  };

  // catalog 항목은 제목, 세부 장르, 플레이 모드, 특징, 유의 요소, 출처 순입니다.
  const rows = [
    ["stardew","Stardew Valley","생활 시뮬레이션",["solo","coop"],["care","calm","build","free","story"],"계절과 하루 일정에 맞춰 농장을 돌봐요.","413150"],
    ["unpacking","Unpacking","공간 꾸미기 퍼즐",["solo"],["build","calm","story","short"],"대사보다 물건과 공간으로 인물의 삶을 보여 줘요.","1135690"],
    ["dorf","Dorfromantik","공간 꾸미기 퍼즐",["solo"],["build","calm","puzzle","short","structure"],"타일을 잇고 점수나 목표에 도전하는 방식이에요.","1455840"],
    ["hike","A Short Hike","탐험 어드벤처",["solo"],["explore","calm","free","short","story"],"한 지역을 돌아보는 짧은 여행이에요.","1055540"],
    ["outer","Outer Wilds","탐험 어드벤처",["solo"],["explore","puzzle","story","free","retry"],"시간이 지나면 탐험 구간이 되풀이돼요.","753640"],
    ["obra","Return of the Obra Dinn","추리 퍼즐",["solo"],["puzzle","story","explore","challenge"],"죽음이 사건의 단서로 등장하고 추리 난도가 있는 편이에요.","653530"],
    ["edith","What Remains of Edith Finch","서사 어드벤처",["solo"],["story","explore","short","structure"],"가족의 죽음을 소재로 한 이야기가 나와요.","501300"],
    ["breach","Into the Breach","턴제 전술",["solo"],["strategy","turn","puzzle","retry","short","structure"],"작은 실수도 다음 수에 영향을 줘요.","590380"],
    ["spire","Slay the Spire","덱빌딩 로그라이크",["solo"],["strategy","turn","retry","challenge"],"도전에 실패하면 그 도전에서 만든 덱을 내려놓고 다시 시작해요.","646570"],
    ["factorio","Factorio","자동화 시뮬레이션",["solo","coop"],["automate","build","strategy","structure","free"],"생산 과정이 길어지면 여러 시설을 동시에 살펴야 해요.","427520"],
    ["hades","Hades","액션 로그라이크",["solo"],["action","retry","challenge","precision","story"],"전투와 재도전이 반복돼요.","1145360"],
    ["celeste","Celeste","정밀 플랫폼 액션",["solo"],["precision","challenge","retry","story","structure"],"기본 모드는 정밀한 조작을 요구해요. 보조 모드가 있어요.","504230"],
    ["overcooked","Overcooked! 2","협동 액션",["solo","coop"],["coop","action","short","structure","challenge"],"시간 제한 안에 주문을 처리해요.","728880"],
    ["itt","It Takes Two","협동 액션",["coop"],["coop","story","puzzle","action","explore"],"두 사람이 함께해야 진행할 수 있어요.","1426210"],
    ["portal","Portal 2","공간 퍼즐",["solo","coop"],["puzzle","coop","story","structure"],"혼자 하는 이야기와 두 사람이 푸는 협동 과정이 따로 있어요.","620"],
    ["rocket","Rocket League","팀 경쟁 액션",["pvp"],["pvp","precision","short","action","challenge"],"자동차를 조작해 상대보다 먼저 공을 골대에 넣어요.","https://www.rocketleague.com/en"],
    ["brawl","Brawlhalla","팀 경쟁 액션",["pvp"],["pvp","action","precision","short","challenge"],"공격을 맞혀 상대를 경기장 밖으로 밀어내는 대전 게임이에요.","291550"],
    ["track","Trackmania","기록 경쟁 레이싱",["solo","pvp"],["pvp","precision","short","retry","challenge"],"같은 코스를 다시 달리며 기록을 줄이는 재미가 커요.","2225070"]
  ];
  const games = rows.map(([id,title,genre,modes,features,note,source]) =>
    ({id,title,genre,modes,features,note,url:source.startsWith("https:") ? source : "https://store.steampowered.com/app/" + source + "/"}));

  // 네 글자는 직접 답한 게임 취향에 작은 보너스만 더합니다.
  const mbtiTags = { E:["coop"],I:["solo"],S:["precision","structure"],N:["explore","free"],
    T:["strategy","puzzle"],F:["story","care"],J:["structure","automate"],P:["free","retry"] };
  const prompts = [
    "게임에서 즐거웠던 순간이 요즘 수업이나 활동에도 있었나요?",
    "혼자 해 보고 싶은 일과 다른 사람과 같이 해 보고 싶은 일은 어떻게 다른가요?",
    "다음 수업에서 게임처럼 한 번 시도해 보고 싶은 게 있나요?"
  ];
  return {version,axes,personality,scale,tags,familyNames,common,branches,mode,modes,genreInfo,games,mbtiTags,prompts};
})();
