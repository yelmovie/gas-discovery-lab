export const APP = { name: '기체 도시 대작전', version: '1.3.1', saveKey: 'gas-city-adventure-v1' };
export const STANDARDS = [
  ['4과15-01','실험을 통해 기체가 무게가 있음을 설명할 수 있다.'],
  ['4과15-02','온도나 압력에 따라 기체의 부피가 달라지는 현상을 관찰하고, 우리 주변에서 예를 찾을 수 있다.'],
  ['4과15-03','일상생활에서 이용되는 기체의 종류와 성질을 조사하고, 여러 가지 기체에 대해 흥미를 느낄 수 있다.'],
  ['4과15-04','기체의 성질을 이용하여 작동시킬 수 있는 장치를 설계하고 만들 수 있다.']
];
// 콘텐츠 검수 정보: 교사 검수 전이므로 needsReview는 true로 둔다(검수 후 reviewer·reviewedAt을 채운다).
export const CONTENT_REVIEW = {needsReview:true,reviewer:null,reviewedAt:null,sources:['2022 개정 과학과 교육과정 성취기준 [4과15-01]~[4과15-04]','경기도교육청 「초등 깊이있는 수업 프레임워크 부록」 77쪽(2026-11-08 확인): 입자 모형 설명은 범위 밖'],scope:'초등 4학년 과학 「여러 가지 기체」'};
export const STAGES = [
 {id:'flow',name:'바람 동력소',chapter:'끊어진 공기 길',short:'공기를 보내요',npc:'air',color:'teal',evidence:'공기 흐름 기록',badge:'바람길 개척자',description:'끊어진 관을 이어요. 공기를 보내 팬을 돌려요.',keyTerms:['공기','이동','밀'],bridge:'다음은 공기의 무게를 비교해요.',reward:'멈춘 풍차가 다시 돌아가요.',standard:'4과15-04',tasks:[
  {id:'flow-1',guided:true,title:'멈춘 환기팬을 돌려요',goal:'관을 돌려 공기 길을 이어요.',pattern:0,why:'공기가 관을 따라 이동해 팬을 밀었어요.',seen:{question:'팬을 돌린 것은 무엇일까요?',options:['관을 따라 온 공기','관 속에 든 물','팬 속의 전기'],answer:'관을 따라 온 공기',retry:'바람 표시가 어디에서 와서 팬에 닿는지 다시 봐요.'}},
  {id:'flow-2',title:'아래쪽 길도 이어 볼까요?',goal:'관을 이어 아래쪽 길을 시험해요.',pattern:1,predict:true,why:'굽은 관을 지나도 공기는 이동해요.'},
  {id:'flow-3',leak:true,title:'바람이 새는 틈을 찾아 막아요',oldTitle:'바람이 새는 곳을 찾아 이어요',goal:'깃털로 새는 틈을 찾아 마개로 막아요.',pattern:5,why:'틈으로 새던 공기가 이제 모두 팬까지 가요. 그래서 팬이 빨라졌어요.'},
  {id:'flow-4',arcade:'wind',title:'온실의 바람길까지 복구해요',goal:'지금까지 찾은 방법으로 새 길을 이어요.',pattern:3,why:'공기는 이동하며 물체를 밀 수 있어요. 이어진 길로 온 공기가 팬을 돌렸어요.',transfer:'부채를 부쳐 바람개비 쪽으로 바람을 보내면, 바람개비는 어떻게 될까요?',answer:'바람에 밀려 돌아가요.',choices:['바람에 밀려 돌아가요.','그대로 멈춰 있어요.','부채 쪽으로 끌려와요.'],example:'/assets/prop-windmill.webp',exampleAlt:'받침에 세운 바람개비',wrongHints:{'그대로 멈춰 있어요.':'방금 공기가 닿은 팬은 어떻게 됐는지 떠올려 봐요.','부채 쪽으로 끌려와요.':'부채를 부치면 공기는 부채에서 멀어지는 쪽으로 움직여요. 그 공기가 바람개비에 닿으면 어떻게 될지 생각해 봐요.'},transferHints:['방금 팬이 언제부터 돌기 시작했는지 떠올려 봐요.','관이 끊겼을 때와 이어졌을 때, 팬에 닿은 공기가 무엇을 했는지 비교해 봐요.','부채를 부치면 공기가 앞으로 움직여요. 움직이는 공기가 바람개비 날개에 닿으면 날개를 어느 쪽으로 할지 골라요.'],transferWhy:'부채로 움직인 공기도 바람개비 날개를 밀어 돌려요.'}
 ]},
 {id:'weight',name:'무게 연구소',chapter:'보이지 않는 무게',short:'무게를 비교해요',npc:'lumi',color:'blue',evidence:'기체 무게 측정 기록',badge:'꼼꼼한 측정가',description:'공기에도 무게가 있을까요? 같은 용기에서 공기의 양만 바꾸어 비교해요.',keyTerms:['무게','같은 용기','공기의 양','0점','수평'],bridge:'다음은 같은 공기의 부피를 비교해요.',reward:'마을의 물류 저울이 다시 작동해요.',standard:'4과15-01',tasks:[
  {id:'weight-1',askBasis:true,title:'공기를 더 넣으면 어떨까요?',goal:'빈 저울을 맞춘 뒤, 공기를 넣기 전후를 재요.',direction:1,minDelta:1,initial:3,level:-2,predict:true,transferTitle:'결론 고르기',transfer:'그러면 공기에도 무게가 있을까요?',answer:'공기에도 무게가 있어요.',choices:['공기에도 무게가 있어요.','공기는 무게가 없어요.','용기만 무게가 있어요.'],wrongHints:{'공기는 무게가 없어요.':'공기를 넣자 숫자가 어떻게 됐나요?','용기만 무게가 있어요.':'같은 용기였어요. 달라진 것은?'},transferHints:['넣기 전과 뒤의 숫자를 비교해 봐요.','용기는 같고 공기의 양만 달라졌어요.']},
  {id:'weight-2',arcade:'weight',title:'공기를 빼면 어떨까요?',goal:'맞춰 둔 저울 그대로, 공기를 빼고 다시 재요.',direction:-1,minDelta:1,initial:6,level:2,prepared:true,predict:true,transfer:'축구공에서 공기가 빠지면 무게는?',answer:'조금 가벼워져요.',choices:['조금 가벼워져요.','그대로예요.','무거워져요.'],example:'/assets/visuals/example-soccer-leak-v1.webp',exampleAlt:'옆 구멍으로 공기가 빠지고 있는 축구공',wrongHints:{'그대로예요.':'저울에서 공기를 빼자 숫자가 달라졌어요. 축구공은 어떨까요?','무거워져요.':'저울에서 공기를 뺐을 때 숫자가 어느 쪽으로 바뀌었나요?'},transferHints:['방금 저울에서 공기를 뺐을 때 숫자가 어떻게 바뀌었는지 떠올려요.','공이 홀쭉해지면 공 속 공기의 양은 어떻게 될까요?','공기에도 무게가 있어요. 공기의 양이 줄면 어느 쪽일까요?'],transferWhy:'축구공에서 공기가 빠지면 빠진 공기의 무게만큼 조금 가벼워져요.'}
 ]},
 {id:'climate',name:'환경 관측소',chapter:'크기가 달라지는 공기',short:'부피 변화를 살펴요',npc:'lumi',color:'coral',evidence:'부피 변화 환경 기록',badge:'환경 탐구자',description:'부피는 차지하는 공간의 크기예요. 압력은 누르는 힘이에요. 온도나 압력을 한 가지씩 바꾸어 비교해요.',keyTerms:['부피','온도','압력','같은 공기','공기','기체의 양','기체'],bridge:'다음은 여러 기체의 성질을 조사해요.',reward:'온실의 온도·압력 장치가 켜져요.',standard:'4과15-02',tasks:[
  {id:'climate-1',askBasis:true,title:'따뜻한 곳으로 옮겨요',goal:'따뜻한 곳으로 바꾸고 처음 부피와 비교해요.',mode:'temperature',target:2,transfer:'찌그러진 탁구공을 뜨거운 물에 넣으면?',answer:'탁구공 속 공기의 부피가 커져 펴져요.',choices:['탁구공 속 공기의 부피가 커져 펴져요.','탁구공 속 공기의 부피가 작아져 더 찌그러져요.','공기의 부피는 그대로라 변하지 않아요.'],wrongHints:{'탁구공 속 공기의 부피가 작아져 더 찌그러져요.':'따뜻한 곳에서 풍선은 커졌나요, 작아졌나요?','공기의 부피는 그대로라 변하지 않아요.':'따뜻한 곳으로 옮기자 풍선 크기가 달라졌어요. 탁구공 속 공기는?'},why:'따뜻한 곳으로 옮기자 풍선이 커졌어요. 온도가 높아지면 기체의 부피가 커져요.',retry:'따뜻한 곳으로 옮긴 뒤 막대 두 개를 다시 볼까요?',clue:'뜨거운 물은 풍선을 옮긴 따뜻한 곳과 같아요.',half:'따뜻한 곳에서 풍선은 커졌어요. 탁구공은?',example:'/assets/visuals/example-pingpong-v1.webp',exampleAlt:'한쪽이 찌그러진 탁구공과 김이 나는 뜨거운 물 한 컵'},
  {id:'climate-2',title:'차가운 곳에서는 어떨까요?',goal:'차가운 곳으로 바꾸고 처음 부피와 비교해요.',mode:'temperature',target:0,transfer:'꼭 닫은 빈 페트병을 냉장고에 넣으면?',answer:'병 속 공기의 부피가 작아져 병이 찌그러져요.',choices:['병 속 공기의 부피가 커져 병이 부풀어요.','병 속 공기의 부피가 작아져 병이 찌그러져요.','공기의 부피는 그대로라 변하지 않아요.'],wrongHints:{'병 속 공기의 부피가 커져 병이 부풀어요.':'차가운 곳에서 풍선은 커졌나요, 작아졌나요?','공기의 부피는 그대로라 변하지 않아요.':'차가운 곳으로 옮기자 풍선 크기가 달라졌어요. 병 속 공기는?'},why:'차가운 곳으로 옮기자 풍선이 작아졌어요. 온도가 낮아지면 기체의 부피가 작아져요.',retry:'차가운 곳으로 옮긴 뒤 막대 두 개를 다시 볼까요?',clue:'냉장고 안은 풍선을 옮긴 차가운 곳과 같아요.',half:'차가운 곳에서 풍선은 작아졌어요. 페트병은?',example:'/assets/visuals/example-fridge-bottle-v1.webp',exampleAlt:'냉장고 선반에 놓인, 뚜껑을 닫은 빈 페트병'},
  {id:'climate-3',title:'피스톤으로 눌러 보아요',goal:'피스톤을 아래로 밀고 누르기 전 부피와 비교해요.',mode:'pressure',target:2,transfer:'입구를 막은 공기 주머니를 꾹 누르면?',answer:'주머니 속 공기의 부피가 작아져요.',choices:['주머니 속 공기가 모두 사라져요.','주머니 속 공기의 부피가 작아져요.','주머니 속 공기의 부피가 커져요.'],wrongHints:{'주머니 속 공기가 모두 사라져요.':'입구를 막았어요. 공기가 빠져나갈 곳이 있을까요?','주머니 속 공기의 부피가 커져요.':'피스톤을 누르자 공기가 차지한 공간은 넓어졌나요, 좁아졌나요?'},why:'피스톤을 누르자 공기가 차지하는 공간이 좁아졌어요. 누르는 압력이 커지면 기체의 부피가 작아져요.',retry:'피스톤을 누른 뒤 막대 두 개를 다시 볼까요?',clue:'공기 주머니는 입구를 막은 피스톤과 같아요.',half:'피스톤을 누르자 공간이 좁아졌어요. 주머니는?',example:'/assets/visuals/example-air-cushion-v1.webp',exampleAlt:'입구를 막은 공기 주머니와 그 위에서 누르려는 손'},
  {id:'climate-4',runStage:true,title:'높은 산의 과자 봉지',goal:'바깥 압력을 낮추고 처음 부피와 비교해요.',mode:'pressure',target:0,transfer:'압력이 낮은 비행기 안, 밀봉한 과자 봉지는?',answer:'바깥 압력이 낮아져 봉지가 더 부풀어요.',choices:['바깥 압력이 낮아져 봉지가 더 부풀어요.','봉지 속 기체가 없어져 봉지가 줄어들어요.','봉지의 크기는 그대로예요.'],wrongHints:{'봉지 속 기체가 없어져 봉지가 줄어들어요.':'봉지는 밀봉했어요. 속의 기체가 빠져나갈 수 있을까요?','봉지의 크기는 그대로예요.':'산꼭대기에서 봉지 크기가 달라졌어요. 비행기 안의 봉지는?'},why:'산꼭대기로 올라가자 봉지가 더 부풀었어요. 바깥 압력이 낮아지면 봉지 속 기체의 부피가 커져요.',retry:'산꼭대기에서 막대 두 개를 다시 볼까요?',half:'비행기 안은 산 아래와 꼭대기 중 어디와 닮았나요?',example:'/assets/visuals/example-airplane-bag-v1.webp',exampleAlt:'비행기 창가 접이식 탁자 위에 놓인 밀봉한 과자 봉지'}
 ]},
 {id:'delivery',name:'기체 배송소',chapter:'알맞은 기체를 찾아요',short:'기체를 골라 보내요',npc:'popo',color:'gold',evidence:'기체 관제 보고서',badge:'기체 해결사',description:'성질은 물질이 가진 특징이에요. 기체의 성질을 조사해 알맞은 쓰임을 찾아요.',keyTerms:['질소','산소','이산화 탄소','성질','반응','호흡','물에 녹는','물에 녹아','불이 타는 것을'],bridge:'다음은 공기로 움직이는 장치를 설계해요.',reward:'식품·생활 시설에 다시 불이 들어와요.',standard:'4과15-03',tasks:[
  {id:'delivery-1',predict:true,test:{art:'pouch',gesture:'turn',name:'사과 봉지 시험',watch:'색이 금방 변하는 사과로 알아봐요.',act:'시곗바늘을 한 바퀴 돌려 시간을 보내요.',seen:{nitrogen:'사과도 봉지도 그대로예요.',oxygen:'사과가 갈색으로 변했어요.',carbon:'사과는 그대로인데 봉지가 쪼그라들었어요.'}},title:'과자 포장실의 부탁',goal:'과자가 변하지 않고, 봉지도 빵빵하게 지켜 줄 기체를 찾아요.',facility:'과자 포장실',prop:'packet',gas:'nitrogen',reason:'다른 물질과 쉽게 반응하지 않아요.',clue:'사과도 그대로이고 봉지도 빵빵한 그림은 어느 것일까요?',why:'질소는 다른 물질과 쉽게 반응하지 않는 성질을 이용해 식품 포장에 쓰여요.'},
  {id:'delivery-2',test:{art:'robot',gesture:'press',name:'숨쉬기 로봇 시험',watch:'몸에 필요한 기체가 들어오면 초록 불이 켜져요.',act:'주름통을 눌렀다 떼며 숨을 세 번 보내요.',seen:{nitrogen:'가슴은 부풀었지만 초록 불이 안 켜져요.',oxygen:'초록 불이 켜지고 로봇이 웃어요.',carbon:'가슴은 부풀었지만 초록 불이 안 켜져요.'}},title:'호흡 지원실의 부탁',goal:'숨 쉬기를 돕는 장치에 넣을 기체를 보내 주세요.',facility:'호흡 지원실',prop:'jar',gas:'oxygen',reason:'사람의 호흡에 필요해요.',clue:'초록 불이 켜진 그림은 어느 것일까요?',why:'산소는 사람의 호흡에 필요한 기체예요. 이곳은 성질과 이용을 살피는 가상 시설이에요.'},
  {id:'delivery-3',test:{art:'bottle',gesture:'shake',name:'물병 흔들기',watch:'탄산음료는 기체를 물에 녹여 만들어요.\n녹으면 병이 찌그러져요.',act:'물병을 좌우로 흔들어요.',seen:{nitrogen:'물병이 그대로예요.',oxygen:'물병이 그대로예요.',carbon:'물병이 안쪽으로 찌그러졌어요.'},learn:'이산화 탄소가 물에 녹아 병 속 기체가 줄었어요.'},title:'탄산음료 공방의 부탁',goal:'톡 쏘는 탄산음료의 기포를 만들 기체를 찾아요.',facility:'탄산음료 공방',prop:'soda',gas:'carbon',reason:'물에 녹는 성질이 있어요.',clue:'병이 찌그러진 그림은 어느 것일까요?',why:'이산화 탄소가 물에 녹아 있는 탄산음료에서는 뚜껑을 열 때 기포를 볼 수 있어요.'},
  {id:'delivery-4',test:{art:'candle',gesture:'pour',name:'촛불 시험',watch:'촛불이 어떻게 변하는지 봐요.',act:'유리컵을 촛불 쪽으로 끌어 기체를 부어요.',seen:{nitrogen:'촛불이 그대로 타요.',oxygen:'촛불이 더 크게 타올라요.',carbon:'촛불이 꺼졌어요.'}},title:'안전 시설의 마지막 부탁',goal:'불을 끄는 일부 소화기에 넣을 기체를 찾아요.',facility:'마을 안전 시설',prop:'toolbox',gas:'carbon',reason:'불이 타는 것을 돕지 않아요.',clue:'촛불이 어떻게 달라졌는지 시험 그림을 비교해 봐요. 불을 끄려는 곳에는 어느 쪽이 맞을까요?',why:'이산화 탄소는 불이 타는 것을 돕지 않아 일부 소화기에 이용돼요. 실제 소화기 사용 실험은 하지 않아요.'}
 ]},
 {id:'engineering',name:'공기 공작소',chapter:'나만의 복구 장치',short:'조립하고 시험해요',npc:'air',color:'teal',evidence:'공기 장치 설계도',badge:'공기 엔지니어',description:'설계는 부품과 연결 방법을 정하는 일이에요. 공기로 움직이는 장치를 만들고 고쳐요.',keyTerms:['공기','부피','온도','반대쪽','성질','설계'],bridge:'이제 탐구 증거와 장치로 코어를 복구해요.',reward:'중앙 공기 코어의 연결부가 열려요.',standard:'4과15-04',tasks:[
  {id:'engineering-1',title:'공기 로켓으로 편지를 보내요',goal:'공기 로켓을 만들어 하늘섬 두 곳에 편지를 보내요.',target:'rocket',concept:'pressure',oldTitle:'공기로 작은 팬을 돌려요',why:'누르면 통 속 공기의 부피가 작아져요. 놓으면 다시 커지면서 로켓을 밀어 올려요.'},
  {id:'engineering-2',title:'저절로 열리는 온실 창문',goal:'한낮에 열리고 밤에 닫히는 창문을 만들어요.',target:'vent',concept:'temperature',oldTitle:'높은 곳의 풍차를 돌려요',why:'따뜻해지면 병 속 공기의 부피가 커져 창문을 밀어 올려요. 식으면 작아져 창문이 닫혀요.'},
  {id:'engineering-3',title:'풍선 자동차로 부품을 날라요',goal:'창고에서 부품을 싣고 승강장으로 돌아와요.',target:'car',concept:'car',oldTitle:'자동차가 나아가게 해요',why:'공기가 나가는 쪽과 반대쪽으로 자동차가 움직여요. 공기를 많이 넣을수록 더 멀리 가요.'},
  {id:'engineering-4',title:'중앙 코어의 복구 장치',goal:'세 장치를 이어 공기 구슬을 코어까지 보내요.',target:'core',concept:'engineering',why:'공기의 성질 세 가지를 이용한 내 장치가 중앙 코어를 다시 움직였어요.'}
 ]}
];
// 무게 재기·조건 바꾸기 결론 뒤 근거(12-12 오후). 오답은 흔한 생각(용기·공기의 양이 바뀌었다, 예상이 그랬다).
export const WEIGHT_BASIS={question:'어떻게 알았나요?',options:['두 기록의 숫자를 비교해서','용기가 커져서','처음 예상이 그래서'],answer:'두 기록의 숫자를 비교해서',retry:'처음과 나중 기록의 숫자를 다시 비교해 봐요.'};
export const CLIMATE_BASIS={question:'어떻게 알았나요?',options:['처음과 바꾼 뒤 막대를 비교해서','공기의 양이 달라져서','처음 예상이 그래서'],answer:'처음과 바꾼 뒤 막대를 비교해서',retry:'처음과 바꾼 뒤 막대를 다시 비교해 봐요.'};
export const GASES = [
 {id:'nitrogen',name:'질소',symbol:'N₂',color:'#417f78',use:'식품 포장',facts:['다른 물질과 쉽게 반응하지 않아요.','공기 중에 가장 많이 들어 있어요.']},
 {id:'oxygen',name:'산소',symbol:'O₂',color:'#4d79a1',use:'호흡 지원',facts:['사람의 호흡에 필요해요.','불이 타는 것을 도와요.']},
 {id:'carbon',name:'이산화 탄소',symbol:'CO₂',color:'#996a4d',use:'탄산음료 · 일부 소화기',facts:['물에 녹는 성질이 있어요.','불이 타는 것을 돕지 않아요.']}
];
export const STORY = [
 {title:'마을의 바람이 멈췄어요',text:'공기 코어가 멈추자 연구시설도 하나둘 멈췄어요. 여우 에어와 함께 고장 난 마을을 살펴볼까요?',image:'title',npc:'air'},
 {title:'직접 해 보고, 증거를 모아요',text:'관을 잇고, 무게를 재고, 부피를 비교해요. 다섯 연구시설을 도울 때마다 내 탐구 기록과 배지가 생겨요.',image:'weight',npc:'lumi'},
 {title:'내 장치로 마을을 되살려요',text:'모은 증거와 직접 만든 공기 장치로 중앙 코어를 움직여요. 모험 끝에는 나만의 연구 기록과 인증서가 남아요.',image:'ending',npc:'popo'}
];
// 공기 공작소(12-24)와 바람 동력소 3번(12-25)은 의뢰가 바뀌었다. 그 전에 남긴 기록(장치 이름 device도, 틈 자리 leak도 없음)은 그때 한 의뢰 이름으로 보여 준다.
export const recordTitle=(task,entry)=>task.oldTitle&&entry&&(entry.details?.device??entry.details?.leak)===undefined?task.oldTitle:task.title;
export function stageById(id){return STAGES.find(s=>s.id===id);}
export function taskById(id){for(const s of STAGES){const t=s.tasks.find(t=>t.id===id);if(t)return {stage:s,task:t};}return null;}
