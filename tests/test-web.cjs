'use strict';
// Run in Node with no network, no real microphone, and no media playback.
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../web/http/index.html'),'utf8');
const code=html.split('<script>')[1].split('</script>')[0];
new Function(code); // parse the full entry point
const cut=code.indexOf('const palette=');
if(cut<0)throw Error('Missing app entry point');
const resizeCode=code.slice(code.indexOf('function resized(){'),code.indexOf('connect();poll();bridge();'));
const fixture=String.raw`
const assert = require('node:assert/strict');
const sent=[],raf=[],draws=[],els={};
let stamp=10;
global.performance={now:()=>stamp};
const windowEvents={}, timers=new Map();let timerId=0,observer;
global.addEventListener=(n,handler)=>{windowEvents[n]=handler;};
global.ResizeObserver=class{constructor(f){observer=f} observe(el){assert(el===document.getElementById('cp-canvas'))}};
const setTimeout=(f,delay)=>{timers.set(++timerId,{f,delay});return timerId;};
const clearTimeout=(id)=>timers.delete(id);
global.WebSocket={OPEN:1};
const element=()=>({hidden:true,children:[{lastChild:{textContent:''}}],dataset:{},style:{},setAttribute(){},addEventListener(){},classList:{toggle(){}},replaceChildren(){},append(){},getContext(){return {drawImage(f,...args){draws.push(args);}};}});
global.document={getElementById(id){return els[id]??=element()},createElement:element,addEventListener(){},documentElement:element()};
global.requestAnimationFrame=f=>raf.push(f);
global.VideoDecoder=class {constructor(o){this.cb=o;this.decodeQueueSize=0;}configure(){this.state='configured';}close(){this.state='closed';}decode(d){this.cb.output({timestamp:d.data.timestamp,displayWidth:1280,displayHeight:720,close(){}});}};
global.EncodedVideoChunk=class {constructor(d){this.data=d}};

global.innerWidth=1280;global.innerHeight=720;global.devicePixelRatio=1;
`;
const checks=String.raw`
ws={readyState:1,send(m){sent.push(JSON.parse(m));}};
function marker(n){const b=new ArrayBuffer(5),v=new DataView(b);v.setUint8(0,3);v.setUint32(1,n,false);receive(b)}
function frame(){const b=new ArrayBuffer(11),v=new DataView(b);v.setUint8(0,2);v.setUint8(1,1);v.setBigUint64(2,1n,false);receive(b)}
const count=()=>sent.filter(e=>e.type==='frame_drawn').length;
marker(71);frame();assert.equal(count(),0);marker(72);raf.shift()();assert.equal(count(),0);
frame();assert.equal(count(),0);raf.shift()();assert.equal(count(),1);assert.equal(sent.at(-1).id,72);assert.equal(draws.length,1);
const mock=(n,reset=0)=>({wifi_channel:149,limits:{info:60,configured:60,setup:30},screen:{id:72,drawn:true,received:1+48*n,pts_us:2e6*n,pts_intervals:120*n,pts_resets:reset,late_gaps:3*n},video:{stream_active:true}});
reportRates(mock(0));
for(let i=0;i<24;i++){frame();frame();raf.shift()()}
stamp+=2000;
reportRates(mock(1));
assert.deepEqual(meters.map(x=>x.textContent),['60.0','24.0','24.0','12.0']);
assert.equal(count(),1);assert.match($('limits').textContent,/5 GHz.*149.*60.*30/);assert.match($('quality').textContent,/跳绘 24.* 3/);
console.log('PASS split counters and band: '+meters.map(x=>x.textContent).join('/')+' fps; '+$('limits').textContent);
stamp+=2000;reportRates(mock(2,1));assert.equal(meters[0].textContent,'—');
marker(73);frame();raf.shift()();assert.equal(count(),2);assert.equal(sent.at(-1).id,73);
canvas.getBoundingClientRect=()=>({left:0,top:0,width:1280,height:720});
canvas.setPointerCapture=()=>{};
let c=sent.filter(t=>t.type==='touch').length;
const point=(t,x)=>({pointerId:7,clientX:x,clientY:61,timeStamp:t,getCoalescedEvents:()=>[{timeStamp:t-1000/120},{timeStamp:t}]});
touch(point(stamp,10),'down');
for(let i=0;i<120;i++){ stamp+=1000/60;touch(point(stamp,11+i),'move');}
touch(point(stamp,131),'up');
assert.equal(sent.filter(t=>t.type==='touch').length-c,122);
assert(history.some(item=>/可见采样 120.0 Hz.*发送 60.0 Hz/.test(item[1])));
console.log('PASS browser 120 Hz coalesced samples, 60 Hz moves, 122 messages including down/up');
touch(point(stamp,11),'down');
for(let i=0;i<20;i++){ stamp+=50;const e=point(stamp,11+i);delete e.getCoalescedEvents; touch(e,'move');}
touch(point(stamp,31),'up');
assert(history.some(item=>/可见采样 20.0 Hz.*发送 20.0 Hz/.test(item[1])));
console.log('PASS uncoalesced fallback visible samples and sends 20 Hz, no new input events generated');
c=sent.filter(t=>t.type==='touch').length;
touch(point(stamp,10),'down');
for(let i=0;i<120;i++){
 stamp+=1000/60;
 const a=point(stamp,11+i);delete a.getCoalescedEvents;
 a.type='pointerrawupdate';touch(a,'move');a.type='pointermove';touch(a,'move');
}
touch(point(stamp,131),'up');
assert.equal(sent.filter(t=>t.type==='touch').length-c,122);
assert.match($('drag-info').textContent,/原始移动.*60.0 Hz/);
touch(point(stamp,40),'down');touch(point(stamp,41),'move');touch(point(stamp,42),'up');
assert.equal(sent.filter(t=>t.type==='touch').length-c,125);
console.log('PASS raw moves accepted once, same-pointer duplicates dropped, ordinary move fallback on fresh contact');
const plans=[];
global.AudioContext=class {
  constructor(){this.state='running';this.currentTime=2;this.destination={};}
  createGain(){return {connect(){},disconnect(){},gain:{value:1,setTargetAtTime(v){this.value=v;}}};}
  createBuffer(ch,n,rate){const a=Array.from({length:ch},()=>new Float32Array(n));return {duration:n/rate,getChannelData(c){return a[c]}}}
  createBufferSource(){return {connect(g){this.out=g},start(t){plans.push([t,this.buffer,this.out])}}}
};
function sound(kind,type,rate,ch){
 let buf=new ArrayBuffer(8+ch*2*rate/100);
 const v=new DataView(buf);
 v.setUint8(0,4);v.setUint8(1,type);v.setUint8(2,kind);v.setUint8(3,ch);v.setUint32(4,rate,false);v.setInt16(8,16384,true);v.setInt16(10,-8192,true);
 receive(buf);
}
sound(1,102,48000,2);sound(2,101,16000,1);sound(129,102,48000,2);
assert.equal(plans.length,3);assert.equal(tracks.size,2);assert(Math.abs(plans[0][0]-plans[1][0]-.03)<1e-6);
assert(Math.abs(plans[2][0]-plans[0][0]-.01)<1e-6);
assert.equal(plans[0][1].getChannelData(0)[0],.5);assert.equal(plans[0][1].getChannelData(1)[0],-.25);
assert.equal(music.gain.value,.22);
sound(1,102,48000,2);assert.equal(music.gain.value,1);
receive(new Uint8Array([5,101,2]).buffer);assert.equal(tracks.size,1);
stopSound();assert.equal(tracks.size,0);
console.log('PASS audio sample channels, concurrent prompt and music, continuous scheduling, duck and resume, stop');
console.log('PASS draw-only ACK, stale frame ignored, fresh ACK on stream change, PTS reset, skipped-frame and gap counts');

function block(type,kind){
  const b=new ArrayBuffer(8+4096),v=new DataView(b);
  v.setUint8(0,4);v.setUint8(1,type);v.setUint8(2,kind);v.setUint8(3,2);v.setUint32(4,48000,false);
  receive(b);
}
plans.length=0;
for(let n=0;n<18;n++)block(102,1);
const media=tracks.get(102*128+1);
assert.equal(media.plan.length,18);
assert(Math.abs(media.end-2-.075-18*1024/48000)<1e-6);
assert.equal(droppedMs,0);
for(let n=0;n<60;n++)block(102,1);
assert(media.end-ac.currentTime<=.90+1e-6 && droppedMs>0);
for(let n=0;n<16;n++)block(101,2);
assert(tracks.get(101*128+2).end-ac.currentTime<=.25+1e-6);
stopSound();
console.log('PASS 18 x 1024 media burst at 48kHz, overflow bounded by 900/250ms');
stamp+=200;
const before=draws.length;
touch(point(stamp,42),'down');
frame();
assert.equal(draws.length,before+1);
touch(point(stamp,42),'up');
stamp+=121;frame();assert.equal(draws.length,before+1);
raf.shift()();assert.equal(draws.length,before+2);
console.log('PASS immediate presentation during touch, normal RAF outside interaction');
global.innerWidth=860;global.innerHeight=720;
regions=[[1280,720],[852,720]];
const lastCount=sent.length;areaUpdates=false;chooseArea();assert.equal(sent.length,lastCount);
areaUpdates=true;
chooseArea();assert.equal(sent.at(-1).type,'view_area');assert.equal(sent.at(-1).index,1);
assert.equal(currentRegion,0);
checkDimensions(1280,720);assert.equal(currentRegion,0);
checkDimensions(852,720);assert.equal(currentRegion,1);
touch(point(stamp,640),'down');assert(Math.abs(sent.at(-1).contacts[0].x-.3328125)<.001);
touch(point(stamp,640),'up');
global.innerWidth=1280;stamp+=1000;chooseArea();assert.equal(sent.at(-1).index,0);
checkDimensions(1280,720);assert.equal(currentRegion,0);
console.log('PASS region requested once, touch scaled only after matching frames, return to wide');
assert.deepEqual(access,{mic:false,gps:false,native:false});
$('gps').onclick();assert.equal(sent.at(-1).gps,true);$('mic').onclick();assert.equal(sent.at(-1).mic,true);
resetAccess();assert.equal(sent.at(-1).mic,false);assert.equal(sent.at(-1).gps,false);
console.log('PASS cabin opt-in and revoke');

// Replay the window from the 8.0 report. FakePhone keeps the encoded width fixed.
function geometry(id,width,encoded=1770,origin=0){
  const b=new ArrayBuffer(17),v=new DataView(b);
  v.setUint8(0,6);v.setUint32(1,id,false);
  [encoded,1040,origin,0,width,1040].forEach((n,i)=>v.setUint16(5+2*i,n,false));
  receive(b);
}
function areaStatus(id=91,cmd=null){
  reportCabin({screen:{id},area_updates:true,regions:[[1770,1040],[1180,1040]],initial_region:1,area_request:cmd});
}
function pic(width,height=1040){
  pending={displayWidth:width,displayHeight:height,close(){}};
  pendingView=sourceRect;
  display();
}
function pointers(x,y=520,state='down'){
  touch({...point(stamp,x),clientY:y},state);
  const last=sent.at(-1);
  assert.equal(last.type,'touch');
  return [last.contacts[0].x,last.contacts[0].y];
}
function pos(x,y,expectedX,expectedY){
  const a=pointers(x,y);
  assert(Math.abs(a[0]-expectedX)<1e-5 && Math.abs(a[1]-expectedY)<1e-5, a+' expected '+[expectedX,expectedY]);
  pointers(x,y,'up');
}
const requests=()=>sent.filter(x=>x.type==='view_area');
canvas.getBoundingClientRect=()=>({left:0,top:0,width:innerWidth,height:innerHeight});
global.innerWidth=1180;global.innerHeight=1040;
stamp+=300;marker(91);areaStatus();geometry(91,1180);
const req0=requests().length;
pic(1770);
assert.equal(requests().length,req0);
assert.deepEqual(draws.at(-1),[0,0,1180,1040,0,0,1180,1040]);
assert.equal(currentRegion,1);assert.equal(canvas.width,1180);
pos(0,0,0,0);pos(590,520,1/3,.5);pos(1179,1039,1179/1770,1039/1040);
areaStatus();assert.match($('layout-info').textContent,/1770×1040 → 1180×1040/);
assert.equal(requests().length,req0);
console.log('PASS 1770x1040 fixed envelope -> 1180x1040, full app height, corner and centre HID coordinates');
geometry(90,1770);pic(1770);assert.equal(canvas.width,1180);
pointers(200);
global.innerWidth=1920;global.innerHeight=1200;
chooseArea();assert.equal(requests().length,req0);
pointers(220,550,'up');chooseArea();assert.equal(requests().at(-1).index,0);
areaStatus(91,{seq:1,index:0,status:200});
pic(1770);assert.equal(canvas.width,1180);
geometry(91,1770);pic(1770);assert.equal(currentRegion,0);
assert.deepEqual(draws.at(-1),[0,0,1770,1040]);
pos(960,600,.5,.5);
const events=sent.length;touch({...point(stamp,420),clientY:1},'down');assert.equal(events,sent.length);
global.innerWidth=1180;global.innerHeight=1040;chooseArea();
assert.equal(requests().at(-1).index,1);
geometry(91,1180);pic(1770);
assert.equal(canvas.width,1180);assert.equal(requests().length,req0+2);
pic(1180);assert.deepEqual(draws.at(-1),[0,0,1180,1040]);
pos(590,520,1/3,.5);
console.log('PASS fullscreen 1920x1200 -> return, two requests, stale ID and padding ignored, no second crop on compact frames');
geometry(91,1140);pic(1770);assert.equal(canvas.width,1770);
geometry(91,1180,1770,6);pic(1770);assert.equal(canvas.width,1770);
geometry(91,1180);pic(1280,720);assert.equal(canvas.width,1280);
geometry(91,0);pic(1770);assert.equal(canvas.width,1770);
areaStatus(91,{seq:4,index:1,status:501});pic(1770);assert.equal(canvas.width,1770);
areaStatus(91,{seq:3,index:1,status:200});pic(1770);assert.equal(canvas.width,1770);
areaStatus(91,{seq:5,index:1,status:200});pic(1770);assert.equal(canvas.width,1180);
geometry(91,1770);pic(1770);assert.equal(canvas.width,1770);
marker(92);areaStatus(92);pic(1770);assert.equal(canvas.width,1770);
console.log('PASS bad geometry, missing header, denied command, old reply, matching reply, header precedence and reconnect');
stamp+=200;
const frames=[];
VideoDecoder.prototype.decode=function(d){frames.push([this,d.data.timestamp]);};
geometry(92,1180);frame();geometry(92,1770);
const [d0,pts]=frames[0];
d0.cb.output({displayWidth:1770,displayHeight:1040,timestamp:pts,close(){}});
raf.shift()();
assert.equal(canvas.width,1180);
frame();
const [d1,t1]=frames[1];
d1.cb.output({displayWidth:1770,displayHeight:1040,timestamp:t1,close(){}});
raf.shift()();assert.equal(canvas.width,1770);
console.log('PASS decoded frame keeps region through a queued display change');

// The shipping profile keeps 1040 lines and both layouts preserve aspect exactly.
function actual(id,initial=1,updates=true,cmd=null){
  reportCabin({screen:{id},area_updates:updates,regions:[[1664,1040],[1180,1040]],initial_region:initial,area_request:cmd});
}
stamp+=2000;marker(101);
global.innerWidth=1180;global.innerHeight=1040;
actual(101);geometry(101,1180,1664);pic(1664);
const first=requests().length;
assert.equal(canvas.width,1180);
pos(0,0,0,0);pos(590,520,590/1664,.5);pos(1179,1039,1179/1664,1039/1040);
global.innerWidth=1920;global.innerHeight=1200;
chooseArea();assert.equal(requests().at(-1).index,0);
assert.equal(currentRegion,1);
geometry(101,1664,1664);pic(1664);
assert.equal(currentRegion,0);
assert.equal(canvas.width*1200,canvas.height*1920);
pos(0,0,0,0);pos(1919,1199,1919/1920,1199/1200);pos(960,600,.5,.5);
global.innerWidth=1180;global.innerHeight=1040;
chooseArea();assert.equal(requests().at(-1).index,1);
geometry(101,1180,1664);pic(1664);
assert.deepEqual(draws.at(-1),[0,0,1180,1040,0,0,1180,1040]);
assert.equal(requests().length,first+2);
console.log('PASS INFOZ exact 1180x1040 -> 1920x1200 -> 1180x1040, 1664x1040 surface and edge/centre HID');
marker(102);global.innerWidth=1920;global.innerHeight=1200;
actual(102,0);geometry(102,1664,1664);pic(1664);
const req1=requests().length;
global.innerWidth=1180;global.innerHeight=1040;
chooseArea();chooseArea();
assert.equal(requests().length,req1+1);
stamp+=2601;chooseArea();stamp+=2601;chooseArea();
assert.equal(requests().length,req1+2);
assert.equal(canvas.width,1664);
geometry(102,1180,1664);pic(1664);assert.equal(tries,0);
marker(103);actual(103,0,false);geometry(103,1180,1664);pic(1664);
assert.equal(canvas.width,1180);assert.equal(requests().length,req1+2);
console.log('PASS no requests on unsupported phones, bounded retries, late compact area after wide launch');
marker(104);
canvas.clientWidth=1180;canvas.clientHeight=1040;
actual(104);geometry(104,1180,1664);pic(1664);
const req2=requests().length,otherTimers=timers.size;
canvas.clientWidth=1460;canvas.clientHeight=1040;windowEvents.resize();
canvas.clientWidth=1920;canvas.clientHeight=1200;observer();windowEvents.resize();
chooseArea();actual(104);assert.equal(requests().length,req2);
assert.equal(timers.size,otherTimers+1);
const fire=()=>{const t=timers.get(regionTimer);assert.equal(t.delay,260);timers.delete(regionTimer);stamp+=t.delay;t.f();};
fire();assert.equal(requests().length,req2+1);
assert.deepEqual(requests().at(-1),{type:'view_area',id:104,index:0});
assert.deepEqual(sent.filter(x=>x.type==='viewport').at(-1),{type:'viewport',width:1920,height:1200});
geometry(104,1664,1664);pic(1664);
canvas.clientWidth=1180;canvas.clientHeight=1040;observer();fire();
assert.deepEqual(requests().at(-1),{type:'view_area',id:104,index:1});
assert.equal(requests().length,req2+2);
geometry(104,1180,1664);pic(1664);
assert.equal(timers.size,otherTimers);assert.equal(canvas.width,1180);
console.log('PASS CSS size observer and window resize debounce during intermediate sizes, one update per change');
let modes=[];
VideoDecoder.prototype.configure=function(c){modes.push(c.hardwareAcceleration);this.state='configured'};
mode=0;software=false;reset();frame();
decoder.cb.error();frame();decoder.cb.error();frame();
assert.deepEqual(modes,['prefer-hardware','no-preference','prefer-software']);
console.log('PASS hardware preference and two fallback steps');
})();
`;
new Function('require',fixture+code.slice(0,cut)+resizeCode+checks)(require);
