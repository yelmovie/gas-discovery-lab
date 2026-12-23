// 개념영상 10편의 데이터. 그림은 게임 안의 실제 소품(public/assets)만 쓰고, 없는 것(탱크·물통·눈금판)만 코드로 그린다.
// 장면 0·1·2는 앱 자막 3개(src/concept-clips.js)와 같은 순서·같은 시각(cueAt)으로 나뉜다. 입자 모형은 넣지 않는다.
const fan=(x,y,s)=>[{id:'housing',src:'fan-housing-v1.webp',x,y,w:s,h:s},{id:'rotor',src:'fan-rotor-v1.webp',x:Math.round(x+s*.18),y:Math.round(y+s*.07),w:Math.round(s*.64),h:Math.round(s*.70),style:'z-index:2'}].reverse();
const spin=(at,until,start=0)=>[{sel:'#rotor',at,dur:1.1,from:{rotation:start},to:{rotation:start+130},ease:'power2.in'},{sel:'#rotor',at:at+1.1,dur:until-at-1.1,from:{rotation:start+130},to:{rotation:start+130+(until-at-1.1)*360},ease:'none'}];
const swap=(out,inn,at)=>[{sel:out,at,dur:.15,from:{opacity:1},to:{opacity:0},ease:'power1.in'},{sel:inn,at:at+.08,dur:.25,from:{opacity:0},to:{opacity:1},ease:'power1.out'}];
// 2026-12-11 지금 활동 화면에 맞춤: 관측소 배경 그림을 노트에 붙인 사진 카드, 배송소 기체 통 카드(게임 그림·이름)와 고른 카드 테두리.
const card=(id,src,x,y,w,h,style='')=>({id,x,y,w,h,style,html:`<div style="position:relative;width:100%;height:100%;border-radius:36px;overflow:hidden;border:6px solid #1f6f6c;box-shadow:0 10px 0 #1f6f6c2e;background:#fffdf3"><img id="${id}-img" src="assets/${src}" alt="" style="position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover"></div>`});
// 게임 캔버스의 놋쇠·나무 막대(stage.js S.rod)와 같은 색 막대를 SVG로 그린다.
const TONES={brass:['#7d5518','#c8923a','#f6dc9b'],cream:['#a8946a','#e9d9b4','#fffaf0'],teal:['#0c3f41','#1d6f6c','#69b8ad'],wood:['#7a4a1e','#b9793a','#e2ab6b']};
const svg=(w,h,body)=>`<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="position:absolute;left:0;top:0;overflow:visible"><defs>${Object.entries(TONES).map(([id,[d,m,l]])=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m}"/><stop offset=".28" stop-color="${l}"/><stop offset=".6" stop-color="${m}"/><stop offset="1" stop-color="${d}"/></linearGradient>`).join('')}</defs>${body}</svg>`;
const bar=(x0,y0,x1,y1,t,tone='brass')=>`<g transform="translate(${x0} ${y0}) rotate(${+(Math.atan2(y1-y0,x1-x0)*180/Math.PI).toFixed(1)})"><rect y="${-t/2}" width="${+Math.hypot(x1-x0,y1-y0).toFixed(1)}" height="${t}" rx="${Math.min(t/2,7)}" fill="url(#${tone})" stroke="#3f2f14" stroke-opacity=".4" stroke-width="2"/></g>`;
const GAS_NAMES={oxygen:'산소',nitrogen:'질소',carbon:'이산화 탄소'};
const can=(gas,x,y=330,w=215)=>[{id:gas,src:`gas-${gas}-v1.webp`,x,y,w,h:Math.round(w*256/194),style:'z-index:2'},{id:gas+'-name',x:x-60,y:y+300,w:w+120,h:56,style:'z-index:2',html:`<div style="text-align:center;font-size:42px;line-height:56px">${GAS_NAMES[gas]}</div>`}];
const pick=(id,x,y=300,w=275,h=420)=>({id,x,y,w,h,style:'opacity:0;z-index:1',html:'<div style="width:100%;height:100%;border-radius:30px;border:8px solid #2a8f8a;background:#d6ebe4"></div>'});
const dim=(ids,at)=>ids.map(id=>({sel:'#'+id,at,dur:.4,from:{opacity:1},to:{opacity:.3},ease:'power1.inOut'}));
const chip=(text,gold=false)=>`<div style="height:100%;display:grid;place-items:center;border-radius:22px;border:6px solid ${gold?'#c98a1c':'#2a8f8a'};background:#fffdf3;font-size:34px;white-space:nowrap">${text}</div>`;

export const films=[
{id:'flow',question:'공기로 팬을 돌릴 수 있을까?',conclusion:'이동하는 <em>공기</em>가 팬을 밀어 돌려요',
 // 게임(바람 동력소)처럼 관 한 칸이 돌아가 있어 길이 끊기고 바람이 샌다 → 그 칸을 90° 돌려 이으면 공기가 팬까지 간다.
 objects:[{id:'pump',src:'prop-pump.webp',x:150,y:360,w:380,h:380},{id:'pipeA',src:'pipe-straight-v1.webp',x:470,y:355,w:390,h:390},{id:'pipeB',src:'pipe-straight-v1.webp',x:850,y:355,w:390,h:390},
  {id:'leak',src:'air-gust-v1.webp',x:830,y:380,w:260,h:113,style:'opacity:0;z-index:3'},...fan(1230,300,420)],
 shadows:[{x:190,y:720,w:300},{x:1290,y:700,w:300}],
 flows:[{id:'f0',d:'M545 550 L840 550',window:[2.0,5.0],out:4.9},{id:'f1',d:'M545 550 L1240 550',head:'M1205 518 L1244 550 L1205 582',window:[5.4,12]}],
 actions:[{sel:'#pipeB',at:0,dur:.01,from:{rotation:90},to:{rotation:90}},{sel:'#pump',at:1.7,dur:.3,from:{scaleY:1,transformOrigin:'50% 100%'},to:{scaleY:.94},ease:'power2.in'},{sel:'#pump',at:2.0,dur:.45,from:{scaleY:.94,transformOrigin:'50% 100%'},to:{scaleY:1},ease:'back.out(2)'},
  {sel:'#leak',at:2.5,dur:.7,from:{opacity:0,x:-40,y:30,rotation:-30},to:{opacity:1,x:0,y:0,rotation:-30},ease:'power2.out'},{sel:'#leak',at:3.2,dur:1.4,from:{x:0,y:0,rotation:-30},to:{x:30,y:-24,rotation:-30},ease:'sine.inOut'},
  {sel:'#pipeB',at:4.7,dur:.55,from:{rotation:90},to:{rotation:0},ease:'back.out(1.4)'},{sel:'#leak',at:4.9,dur:.3,from:{opacity:1},to:{opacity:0},ease:'power1.in'},...spin(7.4,12)],
 tags:[{beat:0,x:340,y:370},{beat:1,x:1045,y:470},{beat:2,x:1440,y:300,gold:true}],
 zoom:{x:860,y:550,scale:1.2,at:4.1}},

{id:'weight',question:'공기에도 무게가 있을까?',conclusion:'기체에도 <em>무게</em>가 있어요',
 // 게임(무게 연구소)과 같은 숫자·자리수: 빈 저울 0.64 g → 0점 0.00 g → 용기(공기 3칸) 150.24 g → 2칸 넣기 150.40 g → 3칸 빼기 150.16 g (150 + 0.08×칸).
 // 공기는 용기 초록 밸브에서 바람으로 들어가고 나간다(12-07 다듬기), 칸 막대와 바뀔 때 빛나는 숫자도 게임과 같다.
 objects:[{id:'scale',src:'prop-scale.webp',x:560,y:300,w:560,h:560},{id:'jar',src:'air-jar-v2.webp',x:690,y:246,w:300,h:341,style:'opacity:0'},
  {id:'puffIn',src:'air-gust-v1.webp',x:570,y:205,w:240,h:104,style:'opacity:0;z-index:3'},{id:'puffOut',src:'air-gust-v1.webp',x:870,y:215,w:240,h:104,style:'opacity:0;z-index:3'},
  {id:'readout',x:1240,y:330,w:440,h:150,html:'<div class="readout" id="rbox" style="width:100%;height:100%">'+['0.64','0.00','150.24','150.32','150.40','150.32','150.24','150.16'].map((v,i)=>`<span id="r${i}"${i?' style="opacity:0"':''}>${v} g</span>`).join('')+'</div>'},
  {id:'meter',x:1240,y:510,w:440,h:60,style:'opacity:0',html:'<div style="display:flex;align-items:center;gap:8px;height:100%;font-size:38px"><span style="margin-right:10px">공기</span>'+Array.from({length:8},(_,i)=>`<i id="c${i}" style="flex:1;height:34px;border-radius:8px;background:${i<3?'#2a8f8a':'#dbe6dc'}"></i>`).join('')+'</div>'},
  {id:'diff',x:1340,y:600,w:240,h:80,style:'opacity:0',html:'<div style="position:relative;width:100%;height:100%;border-radius:20px;background:#fffdf3;border:5px solid #c98a1c;font-size:48px;display:grid;place-items:center"><span id="d0" style="position:absolute">+0.16 g</span><span id="d1" style="position:absolute;opacity:0">−0.24 g</span></div>'}],
 actions:[...swap('#r0','#r1',1.6),{sel:'#jar',at:2.0,dur:.8,from:{y:-240,opacity:0},to:{y:0,opacity:1},ease:'power3.out'},...swap('#r1','#r2',2.8),{sel:'#meter',at:2.9,dur:.4,from:{opacity:0},to:{opacity:1},ease:'power1.out'},
  ...[[4.4,3,'#r2','#r3',true],[5.3,4,'#r3','#r4',true],[8.4,4,'#r4','#r5',false],[9.1,3,'#r5','#r6',false],[9.8,2,'#r6','#r7',false]].flatMap(([at,cell,a,b,fill])=>[
   {sel:fill?'#puffIn':'#puffOut',at,dur:.55,from:{opacity:0,x:fill?-40:0,y:fill?-10:0,rotation:fill?14:-16},to:{opacity:1,x:fill?0:40,y:fill?0:-12,rotation:fill?14:-16},ease:'power2.out'},
   {sel:fill?'#puffIn':'#puffOut',at:at+.55,dur:.25,from:{opacity:1},to:{opacity:0},ease:'power1.in'},
   {sel:'#c'+cell,at:at+.3,dur:.2,from:{backgroundColor:fill?'#dbe6dc':'#2a8f8a'},to:{backgroundColor:fill?'#2a8f8a':'#dbe6dc'},ease:'none'},
   ...swap(a,b,at+.35),{sel:'#rbox',at:at+.35,dur:.6,from:{backgroundColor:'#2f8a7f'},to:{backgroundColor:'#163f42'},ease:'power1.out'}]),
  {sel:'#diff',at:6.0,dur:.45,from:{opacity:0,y:16},to:{opacity:1,y:0},ease:'expo.out'},...swap('#d0','#d1',10.3)],
 tags:[{beat:0,x:1460,y:320},{beat:1,x:500,y:330,gold:true},{beat:2,x:1460,y:320,gold:true}],
 zoom:{x:1100,y:430,scale:1.16}},

{id:'temperature',question:'따뜻해지면 기체의 부피는?',conclusion:'따뜻하면 <em>부피</em>가 커지고, 차가우면 작아져요',
 // 게임(환경 관측소 1·2)처럼 병을 「따뜻한 곳」「차가운 곳」으로 옮긴다: 관측소 배경 그림 카드가 바뀐다. 점선 원 = 처음 크기(게임의 「처음 크기」).
 // 차가운 곳에서는 처음보다 작아진다(게임 2번 의뢰와 같음).
 objects:[card('room','climate-room-v1.webp',400,200,1120,620),card('warm','climate-warm-v1.webp',400,200,1120,620,'opacity:0'),card('cold','climate-cold-v1.webp',400,200,1120,620,'opacity:0'),
  {id:'bottle',src:'empty-bottle-v1.webp',x:810,y:430,w:300,h:360,style:'z-index:2'},{id:'balloon',src:'prop-balloon.webp',x:810,y:176,w:300,h:300,style:'z-index:1'},
  {id:'start',x:897,y:313,w:126,h:126,style:'opacity:0;z-index:3',html:'<div style="width:100%;height:100%;border-radius:50%;border:6px dashed #fffdf3;box-shadow:0 0 0 3px #1f6f6c"></div>'}],
 actions:[{sel:'#balloon',at:0,dur:.01,from:{scale:.5,transformOrigin:'50% 96%'},to:{scale:.5}},
  {sel:'#warm',at:4.1,dur:.6,from:{opacity:0},to:{opacity:1},ease:'power1.inOut'},{sel:'#start',at:4.5,dur:.4,from:{opacity:0},to:{opacity:1},ease:'power1.out'},{sel:'#balloon',at:4.8,dur:2.6,from:{scale:.5},to:{scale:.86},ease:'power1.inOut'},
  {sel:'#cold',at:8.1,dur:.6,from:{opacity:0},to:{opacity:1},ease:'power1.inOut'},{sel:'#balloon',at:8.6,dur:2.2,from:{scale:.86},to:{scale:.38},ease:'power1.inOut'}],
 tags:[{beat:0,x:960,y:300},{beat:1,x:1360,y:300,gold:true},{beat:2,x:1360,y:300}],
 zoom:{x:960,y:420,scale:1.15}},

// 게임 환경 관측소 3(피스톤을 밀어 압력 높이기, 「처음 높이」 점선)과 4(산꼭대기에서 밀봉 봉지가 부풂)를 장면 순서대로 보여 준다.
{id:'pressure',question:'누르는 힘이 바뀌면 공기의 부피는?',conclusion:'압력이 높으면 <em>부피</em>가 줄고, 낮으면 커져요',
 objects:[card('room','climate-room-v1.webp',400,200,1120,620),card('mountain','mountain-backdrop.webp',400,200,1120,620,'opacity:0'),
  {id:'air',x:893,y:574,w:134,h:162,html:'<div style="width:100%;height:100%;background:#7cc6bf;opacity:.55;border-radius:4px"></div>'},{id:'chamber',src:'pressure-chamber-v1.webp',x:840,y:430,w:240,h:360,style:'z-index:1'},{id:'plunger',src:'pressure-plunger-v1.webp',x:840,y:250,w:240,h:360,style:'z-index:2'},
  {id:'start',x:893,y:554,w:380,h:40,style:'opacity:0;z-index:3',html:'<div style="position:relative;height:100%"><div style="position:absolute;left:0;top:17px;width:200px;border-top:6px dashed #1f6f6c"></div><div style="position:absolute;left:208px;top:0;padding:0 14px;font-size:30px;line-height:40px;background:#fffdf3;border-radius:20px;color:#1f6f6c">처음 높이</div></div>'},
  {id:'press',x:1100,y:236,w:80,h:120,style:'opacity:0;z-index:3',html:'<svg viewBox="0 0 80 120" width="80" height="120"><path d="M40 6 V100 M12 72 L40 106 L68 72" stroke="#c98a1c" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'},
  {id:'bagA',src:'bag-normal.webp',x:830,y:420,w:260,h:313,style:'opacity:0;z-index:2'},{id:'bagB',src:'bag-puffed.webp',x:793,y:342,w:334,h:391,style:'opacity:0;z-index:2'}],
 actions:[{sel:'#press',at:4.3,dur:.4,from:{opacity:0,y:-20},to:{opacity:1,y:0},ease:'expo.out'},{sel:'#plunger',at:4.7,dur:1.8,from:{y:0},to:{y:62},ease:'power2.inOut'},{sel:'#press',at:4.7,dur:1.8,from:{y:0},to:{y:62},ease:'power2.inOut'},{sel:'#air',at:4.7,dur:1.8,from:{scaleY:1,transformOrigin:'50% 100%'},to:{scaleY:.62},ease:'power2.inOut'},
  {sel:'#start',at:5.0,dur:.4,from:{opacity:0},to:{opacity:1},ease:'power1.out'},
  ...['#press','#start','#plunger','#chamber','#air'].map(sel=>({sel,at:8.0,dur:.35,from:{opacity:1},to:{opacity:0},ease:'power1.in'})),
  {sel:'#mountain',at:8.1,dur:.6,from:{opacity:0},to:{opacity:1},ease:'power1.inOut'},{sel:'#bagA',at:8.5,dur:.4,from:{opacity:0,y:20},to:{opacity:1,y:0},ease:'expo.out'},
  {sel:'#bagB',at:9.3,dur:.3,from:{opacity:0},to:{opacity:1},ease:'power1.out'},{sel:'#bagA',at:9.6,dur:.1,from:{opacity:1},to:{opacity:0},ease:'none'},{sel:'#bagB',at:9.3,dur:1.6,from:{scale:.78,transformOrigin:'50% 100%'},to:{scale:1},ease:'power2.inOut'}],
 tags:[{beat:0,x:1250,y:640},{beat:1,x:1330,y:330,gold:true},{beat:2,x:1300,y:330,gold:true}],
 zoom:{x:960,y:460,scale:1.15}},

// 게임 배송소 의뢰 1: 기체 통 세 개 가운데 질소를 골라 공급관으로 보내면 과자 봉지가 나온다(고른 카드 테두리).
{id:'nitrogen',question:'과자 봉지에 왜 질소를 넣을까?',conclusion:'쉽게 반응하지 않는 <em>질소</em>로 과자를 지켜요',
 objects:[...can('oxygen',170),...can('nitrogen',420),...can('carbon',670),pick('pickN',390),
  {id:'packet',src:'prop-packet.webp',x:1060,y:320,w:420,h:420},
  {id:'shield',x:1020,y:280,w:500,h:518,style:'z-index:2',html:'<svg viewBox="0 0 540 560" width="500" height="518"><path id="shieldpath" d="M270 20 L510 110 V280 Q495 470 270 540 Q45 470 30 280 V110 Z" fill="none" stroke="#2a8f8a" stroke-width="12" stroke-dasharray="1700" stroke-dashoffset="1700" stroke-linejoin="round"/></svg>'}],
 shadows:[{x:1110,y:745,w:320}],
 flows:[{id:'hose',d:'M560 340 C 700 180, 950 190, 1090 410',head:'M1050 388 L1090 410 L1086 364',window:[1.6,4.4],out:4.3}],
 actions:[{sel:'#pickN',at:1.0,dur:.35,from:{opacity:0},to:{opacity:1},ease:'power1.out'},...dim(['oxygen','oxygen-name','carbon','carbon-name'],1.2),
  {sel:'#packet',at:1.9,dur:1.6,from:{scale:.92},to:{scale:1},ease:'power2.out'},{sel:'#shieldpath',at:8.4,dur:1.2,from:{strokeDashoffset:1700},to:{strokeDashoffset:0},ease:'power2.inOut'}],
 tags:[{beat:0,x:1270,y:310},{beat:1,x:527,y:300,gold:true},{beat:2,x:1680,y:480}],
 zoom:{x:527,y:470,scale:1.15}},

// 게임 배송소 의뢰 2: 호흡 지원실의 부탁(시설 그림) → 산소 통을 골라 보내면 호흡 지원 장치가 나온다. 공기 성분 막대는 게임에 없어 뺐다.
{id:'oxygen',question:'숨 쉬기를 돕는 기체는?',conclusion:'<em>산소</em>는 호흡에 필요해요',
 objects:[card('room','facility-breathing-v1.webp',1020,230,560,560),...can('nitrogen',170),...can('carbon',420),...can('oxygen',670),pick('pickO',640),
  {id:'support',src:'oxygen-support-v1.webp',x:1060,y:270,w:480,h:480,style:'opacity:0'}],
 flows:[{id:'o2',d:'M800 340 C 900 200, 1020 220, 1110 420',head:'M1074 393 L1110 420 L1114 375',color:'#c98a1c',window:[8.6,12]}],
 actions:[{sel:'#pickO',at:4.4,dur:.35,from:{opacity:0},to:{opacity:1},ease:'power1.out'},...dim(['nitrogen','nitrogen-name','carbon','carbon-name'],4.6),
  {sel:'#room',at:8.1,dur:.5,from:{opacity:1},to:{opacity:0},ease:'power1.inOut'},{sel:'#support',at:8.3,dur:.7,from:{opacity:0,y:30},to:{opacity:1,y:0},ease:'expo.out'}],
 tags:[{beat:0,x:1300,y:230},{beat:1,x:777,y:300,gold:true},{beat:2,x:1300,y:270,gold:true}],
 zoom:{x:777,y:470,scale:1.15}},

{id:'carbon',question:'탄산음료의 기포는 무엇일까?',conclusion:'녹아 있던 <em>이산화 탄소</em>가 기포로 나와요',
 objects:[{id:'soda',src:'prop-soda.webp',x:730,y:300,w:460,h:460},{id:'lid',x:830,y:300,w:260,h:52,style:'z-index:2',html:'<div style="width:100%;height:100%;border-radius:16px 16px 10px 10px;background:#1f6f6c;border:5px solid #123f3d"></div>'},
  {id:'bubbles',x:850,y:380,w:220,h:330,style:'z-index:1',html:'<svg viewBox="0 0 220 330" width="220" height="330">'+[[40,300,14],[80,320,11],[115,290,16],[150,312,12],[185,300,11],[60,250,10],[130,262,12],[170,244,10],[70,300,13],[120,310,15],[165,296,12]].map(([x,y,r],i)=>`<circle class="bb" id="bb${i}" cx="${x}" cy="${y}" r="${r}" fill="#ffffff" fill-opacity=".85" stroke="#3f7fa6" stroke-width="5" opacity="0"/>`).join('')+'</svg>'}],
 shadows:[{x:820,y:742,w:280}],
 actions:[{sel:'#lid',at:4.2,dur:.7,from:{y:0,rotation:0,opacity:1},to:{y:-150,rotation:-16,opacity:0},ease:'power3.out'},
  ...[0,1,2,3,4,5,6,7].map(i=>({sel:'#bb'+i,at:4.6+i*.22,dur:1.6,from:{y:0,opacity:1},to:{y:-300,opacity:0},ease:'power1.in',repeat:true})),
  // 마지막 장면(포스터)에도 기포가 보이도록 세 개는 올라가다 멈춘다.
  ...[8,9,10].map(i=>({sel:'#bb'+i,at:9.6+(i-8)*.35,dur:1.5,from:{y:0,opacity:0},to:{y:-120-(i-8)*40,opacity:1},ease:'power2.out'}))],
 tags:[{beat:0,x:960,y:290},{beat:1,x:1290,y:420,gold:true},{beat:2,x:1290,y:560}],
 zoom:{x:960,y:500,scale:1.22}},

// 게임 배송소 의뢰 4: 불에 대한 성질 카드 두 장을 견주어 이산화 탄소를 고르고, 공급관으로 보내면 소화기가 나온다.
{id:'extinguisher',question:'소화기에 이산화 탄소를 쓰는 까닭은?',conclusion:'성질에 맞게 <em>기체</em>를 골라 써요',
 objects:[...can('oxygen',260),...can('carbon',760),pick('pickC',730),
  {id:'chipO',x:167,y:738,w:400,h:72,html:chip('불이 타는 것을 도와요')},{id:'chipC',x:607,y:738,w:520,h:72,html:chip('불이 타는 것을 돕지 않아요',true)},
  {id:'ext',src:'co2-extinguisher-v1.webp',x:1260,y:290,w:333,h:500,style:'opacity:0'}],
 flows:[{id:'co2',d:'M900 340 C 1000 210, 1150 220, 1250 420',head:'M1214 393 L1250 420 L1254 375',window:[4.8,12]}],
 notes:[{id:'n2',x:160,y:420,at:8.4,html:'실제 소화기 실험은<br>하지 않아요'}],
 actions:[{sel:'#chipO',at:1.0,dur:.45,from:{opacity:0,y:16},to:{opacity:1,y:0},ease:'expo.out'},{sel:'#chipC',at:1.5,dur:.45,from:{opacity:0,y:16},to:{opacity:1,y:0},ease:'expo.out'},
  {sel:'#pickC',at:2.6,dur:.35,from:{opacity:0},to:{opacity:1},ease:'power1.out'},...dim(['oxygen','oxygen-name','chipO'],2.9),
  ...['#oxygen','#oxygen-name','#chipO'].map(sel=>({sel,at:4.1,dur:.4,from:{opacity:.3},to:{opacity:0},ease:'power1.in'})),
  {sel:'#ext',at:4.6,dur:.6,from:{opacity:0,y:30},to:{opacity:1,y:0},ease:'expo.out'}],
 tags:[{beat:0,x:610,y:300},{beat:1,x:1426,y:300,gold:true},{beat:2,x:760,y:300,gold:true}],
 zoom:{x:1080,y:500,scale:1.12}},

// 게임 공작소 의뢰 4: 게임에서 되는 차례(대포 → 수레 → 승강기)대로 구슬이 코어까지 간다. 장치 모양은 src/workshop/chain.js와 같게 SVG로 그린다.
{id:'engineering',question:'공기로 장치를 움직이려면?',conclusion:'공기의 <em>성질</em>로 장치를 움직여요',
 objects:[
  {id:'chamber',x:275,y:560,w:250,h:162,html:svg(250,162,`<rect x="100" y="8" width="130" height="152" rx="14" fill="#e8f8ff" fill-opacity=".7"/>`)},
  {id:'air',x:383,y:572,w:114,h:146,html:'<div style="width:100%;height:100%;background:linear-gradient(#6fc4e6,#2c8fbd);border-radius:0 0 8px 8px"></div>'},
  {id:'piston',x:275,y:560,w:250,h:40,html:svg(250,40,`${bar(24,8,230,8,14)}<circle cx="24" cy="15" r="20" fill="#f2694f" stroke="#7d2f1c" stroke-width="5"/>`)},
  {id:'glass',x:375,y:560,w:130,h:162,html:svg(130,162,`<rect x="3" y="4" width="124" height="155" rx="14" fill="none" stroke="#143f43" stroke-width="6"/>${[1,2,3,4,5,6,7,8,9].map(i=>`<path d="M8 ${156-i*14.6}h${i===5?26:16}" stroke="#143f43" stroke-width="4"/>`).join('')}`)},
  {id:'ball',src:'ws-orb.webp',x:493,y:397,w:62,h:62,style:'z-index:1'},
  {id:'barrel',x:400,y:400,w:170,h:180,style:'z-index:2',html:svg(170,180,`<g transform="translate(45 178) rotate(-61.9)"><rect x="0" y="-36" width="170" height="72" rx="10" fill="url(#cream)" stroke="#3f2f14" stroke-width="3"/><rect x="28" y="-38" width="22" height="76" rx="6" fill="#1f7a74"/><rect x="96" y="-38" width="22" height="76" rx="6" fill="#1f7a74"/><rect x="152" y="-42" width="24" height="84" rx="8" fill="url(#brass)" stroke="#3f2f14" stroke-width="3"/></g>`)},
  {id:'cart',x:730,y:430,w:310,h:292,style:'z-index:2',html:`<div class="shadow" style="left:90px;top:282px;width:220px"></div><img id="g0" src="assets/air-gust-v1.webp" alt="" style="position:absolute;left:-120px;top:158px;width:190px;height:82px;opacity:0"><img id="g1" src="assets/air-gust-v1.webp" alt="" style="position:absolute;left:-60px;top:190px;width:140px;height:60px;opacity:0">
   <img id="bag" src="assets/thermal-balloon-v1.webp" alt="" style="position:absolute;left:153px;top:82px;width:94px;height:110px"><img src="assets/ws-nozzle.webp" alt="" style="position:absolute;left:72px;top:178px;width:140px;height:33px">
   ${svg(310,292,`${bar(132,72,132,236,14,'teal')}${bar(268,72,268,236,14,'teal')}${bar(120,214,280,214,12)}${bar(108,70,292,70,16,'wood')}`)}<img id="w0" src="assets/ws-wheel.webp" alt="" style="position:absolute;left:90px;top:206px;width:84px;height:84px"><img id="w1" src="assets/ws-wheel.webp" alt="" style="position:absolute;left:226px;top:206px;width:84px;height:84px">`},
  {id:'glow',x:1310,y:560,w:200,h:200,style:'opacity:0',html:'<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(#ffb340e6,#ffb34000 68%)"></div>'},
  {id:'lift',x:1310,y:300,w:200,h:422,html:svg(200,422,`${bar(14,20,14,420,10,'teal')}${bar(186,20,186,420,10,'teal')}`)},
  {id:'swell',src:'thermal-balloon-v1.webp',x:1325,y:340,w:170,h:200},{id:'lamp',src:'ws-lamp.webp',x:1369,y:634,w:82,h:88},{id:'flask',src:'empty-bottle-v1.webp',x:1368,y:534,w:84,h:101},
  {id:'warm',x:1382,y:566,w:56,h:58,style:'opacity:0',html:'<div style="width:100%;height:100%;border-radius:12px;background:#ffaa50"></div>'},
  {id:'plate',x:1328,y:496,w:164,h:20,html:svg(164,20,bar(4,10,160,10,16,'wood'))},
  {id:'ramp',x:1490,y:335,w:190,h:50,html:svg(190,50,bar(6,12,186,40,12))},
  {id:'stand',x:1590,y:496,w:250,h:226,html:svg(250,226,`${bar(36,14,36,224,16,'teal')}${bar(214,14,214,224,16,'teal')}${bar(6,12,244,12,20,'wood')}`)},
  {id:'light',x:1523,y:172,w:400,h:400,style:'opacity:0',html:'<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(#befaffee,#78e1ff00 66%)"></div>'},
  {id:'core',src:'air-core.webp',x:1560,y:291,w:300,h:214},
  {id:'rotor',x:1673,y:322,w:100,h:100,html:'<div style="position:relative;width:100%;height:100%;border-radius:50%;overflow:hidden"><img src="assets/air-core.webp" alt="" style="position:absolute;left:-113px;top:-31px;width:300px;height:214px"></div>'}],
 shadows:[{x:330,y:712,w:220},{x:1300,y:712,w:220},{x:1600,y:712,w:240}],
 flows:[{id:'go',d:'M835 386 H975',head:'M950 358 L984 386 L950 414',color:'#c98a1c',window:[4.9,7.1],out:7}],
 actions:[{sel:'#air',at:1,dur:1.1,from:{scaleY:1,transformOrigin:'50% 100%'},to:{scaleY:.36}},{sel:'#piston',at:1,dur:1.1,from:{y:0},to:{y:93}},{sel:'#air',at:2.5,dur:.16,from:{scaleY:.36},to:{scaleY:1},ease:'power2.out'},{sel:'#piston',at:2.5,dur:.16,from:{y:93},to:{y:0},ease:'power2.out'},
  {sel:'#ball',at:2.5,dur:1.1,from:{x:0,y:0},to:{x:406},ease:'none'},{sel:'#ball',at:2.5,dur:.5,from:{y:0},to:{y:-170},ease:'power2.out'},{sel:'#ball',at:3,dur:.6,from:{y:-170},to:{y:41},ease:'power2.in'},
  {sel:'#g0',at:0,dur:.01,from:{scaleX:-1},to:{scaleX:-1}},{sel:'#g1',at:0,dur:.01,from:{scaleX:-1},to:{scaleX:-1}},...[4.7,5.4,6.1].flatMap(at=>[{sel:'#g0',at,dur:.7,from:{scaleX:-1,opacity:1,x:50},to:{scaleX:-1,opacity:0,x:-70},ease:'power1.in'},{sel:'#g1',at:at+.3,dur:.7,from:{scaleX:-1,opacity:1,x:50},to:{scaleX:-1,opacity:0,x:-70},ease:'power1.in'}]),
  {sel:'#bag',at:4.8,dur:2.2,from:{scale:1,transformOrigin:'50% 100%'},to:{scale:.36},ease:'none'},{sel:'#cart',at:4.9,dur:2.1,from:{x:0},to:{x:270}},{sel:'#tag1',at:4.9,dur:2.1,from:{x:0},to:{x:270}},{sel:'#go',at:4.9,dur:2.1,from:{x:0},to:{x:270}},{sel:'#go-head',at:4.9,dur:2.1,from:{x:0},to:{x:270}},{sel:'#ball',at:4.9,dur:2.1,from:{x:406},to:{x:676}},{sel:'#w0',at:4.9,dur:2.1,from:{rotation:0},to:{rotation:368}},{sel:'#w1',at:4.9,dur:2.1,from:{rotation:0},to:{rotation:368}},
  {sel:'#ball',at:7.1,dur:.6,from:{x:676,rotation:0},to:{x:886,rotation:360}},{sel:'#swell',at:0,dur:.01,from:{scale:.18,transformOrigin:'50% 98%'},to:{scale:.18}},{sel:'#glow',at:8.2,dur:.4,from:{opacity:0},to:{opacity:1}},{sel:'#warm',at:8.3,dur:.6,from:{opacity:0},to:{opacity:.55}},
  {sel:'#swell',at:8.6,dur:1.4,from:{scale:.18},to:{scale:1}},{sel:'#plate',at:8.6,dur:1.4,from:{y:0},to:{y:-160}},{sel:'#ball',at:8.6,dur:1.4,from:{y:41},to:{y:-119}},
  {sel:'#ball',at:10.05,dur:.6,from:{x:886,y:-119},to:{x:1199,y:-56},ease:'power1.in'},{sel:'#ball',at:10.6,dur:.12,from:{opacity:1},to:{opacity:0}},{sel:'#light',at:10.6,dur:.4,from:{opacity:0},to:{opacity:1},ease:'power2.out'},{sel:'#rotor',at:10.6,dur:1.4,from:{rotation:0},to:{rotation:560},ease:'power1.in'}],
 tags:[{beat:0,x:440,y:738,down:true},{beat:1,x:770,y:738,down:true,gold:true,delay:.7},{beat:2,x:1410,y:738,down:true,delay:.4}],
 zoom:{x:960,y:560,scale:1.04}},

// 게임 공작소 의뢰 3: 지금 게임의 차체 그림에 풍선을 붙인 모습(engineering-visuals.css .car-balloon과 같은 자리). 바람 그림이 뒤로 나간다.
{id:'car',question:'풍선 자동차는 왜 앞으로 갈까?',conclusion:'공기는 뒤로, <em>자동차</em>는 앞으로',
 objects:[{id:'road',x:90,y:752,w:1760,h:20,html:'<div style="width:100%;height:8px;margin-top:6px;border-radius:4px;background:repeating-linear-gradient(90deg,#b9a77a 0 60px,transparent 60px 100px)"></div>'},
  {id:'car',x:560,y:330,w:480,h:431,style:'z-index:2',html:'<div style="position:relative;width:100%;height:100%"><img id="g0" src="assets/air-gust-v1.webp" alt="" style="position:absolute;left:-211px;top:-26px;width:192px;height:83px;opacity:0"><img id="g1" src="assets/air-gust-v1.webp" alt="" style="position:absolute;left:-173px;top:43px;width:144px;height:63px;opacity:0"><img src="assets/air-car-body-v1.webp" alt="" style="position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain"><img id="cballoon" src="assets/prop-balloon.webp" alt="" style="position:absolute;left:-10px;top:-112px;width:163px;height:163px"></div>'},
  {id:'fwd',x:1650,y:540,w:170,h:80,style:'opacity:0',html:'<svg viewBox="0 0 170 80" width="170" height="80"><path d="M10 40 H150 M114 10 L156 40 L114 70" stroke="#c98a1c" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'}],
 actions:[{sel:'#cballoon',at:0,dur:.01,from:{rotation:-45,scale:1,transformOrigin:'50% 100%'},to:{rotation:-45,scale:1}},{sel:'#g0',at:0,dur:.01,from:{scaleX:-1},to:{scaleX:-1}},{sel:'#g1',at:0,dur:.01,from:{scaleX:-1},to:{scaleX:-1}},
  {sel:'#g0',at:4.3,dur:1.2,from:{opacity:1,x:40},to:{opacity:0,x:-80},ease:'power1.in',repeat:true},{sel:'#g1',at:4.7,dur:1.2,from:{opacity:1,x:40},to:{opacity:0,x:-80},ease:'power1.in',repeat:true},
  {sel:'#cballoon',at:4.4,dur:5.6,from:{scale:1},to:{scale:.72},ease:'power1.inOut'},{sel:'#car',at:8.2,dur:1.9,from:{x:0},to:{x:600},ease:'power2.inOut'},{sel:'#fwd',at:8.4,dur:.5,from:{opacity:0,x:-30},to:{opacity:1,x:0},ease:'expo.out'}],
 tags:[{beat:0,x:860,y:320},{beat:1,x:380,y:420,gold:true,down:true},{beat:2,x:1480,y:320,delay:1.6}],
 zoom:{x:620,y:520,scale:1.2}}
];
