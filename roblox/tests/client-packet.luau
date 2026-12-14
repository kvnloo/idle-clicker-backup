local P=require('../src/ClientPacket');local G=require('../core');local S=require('../src/Session')
local count=0
local function check(ok,msg)count+=1;assert(ok,msg)end
local baseline=S.snapshot(S.new(1000),1000)
check(G.D(P.read(baseline,-1).state.cur[1]):eq(10),'valid server snapshot')
for _,v in ipairs({false,17,'bad',{v=1,revision=0/0,state={}},{v=1,revision=math.huge,state={}},{v=1,revision=-1,state={}},{v=1,revision=1,state='wrong'}})do check(P.read(v,0)==nil,'invalid envelope')end
for _,v in ipairs({true,42,'wrong',{false,42,'wrong',{}, {id='bad',level=2},{id='c0_0',level='bad'},{id='c0_0',level=math.huge}}})do
 local p=table.clone(baseline);p.pulls=v;p.starved=v;p.toasts=v;p.prefs=v;p.offline=v;p.reply=v;p.droneLeft=v;p.saveStatus=v
 local q=P.read(p,0);check(q~=nil,'sanitize sibling presentation fields');check(#q.pulls==0,'bad pull elements removed');check(type(q.prefs.tutorial)=='table' and type(q.prefs.panels)=='table','safe preference maps');check(q.droneLeft==0,'bad drone timer cleared');G.load(q.state)
end
local p=table.clone(baseline);p.pulls={false,{id='c0_0',level=1,up=true}};p.starved={true,'true'};p.toasts={false,'first'};p.prefs={mode='max',tutorial={buy=true,evil='true'},panels={index=true},fxLow=true};p.offline={sec=3600,gain='1e1000'}
local q=P.read(p,0);check(#q.pulls==1 and q.pulls[1].id=='c0_0','valid pull following invalid element retained');check(q.starved[1] and not q.starved[2],'booleans exact');check(q.prefs.tutorial.buy and not q.prefs.tutorial.evil,'preference elements validated');check(q.offline.gain:eq('1e1000'),'unbounded gain retained')
for _,action in ipairs({'research','openPulls','unlockTab','droneCatch','prestige'})do
 for _,result in ipairs({true,42,'wrong',{false,'bad'},{name={},desc=true}})do
  p.reply={id=1,ok=true,action=action,result=result};local r=P.read(p,0).reply
  check(type(r)=='table','reply never throws')
  if action=='research'then check(r.result==nil,'malformed research cannot reach callback')end
  if action=='openPulls' or action=='unlockTab'then check(type(r.result)=='table' and #r.result==0,'malformed pack cannot reach callback')end
 end
end
p.reply={id=1,ok=true,action='research',result={name='Discovery',desc='Effect'}};check(P.read(p,0).reply.result.name=='Discovery','valid research')
p.reply={id=1,ok=true,action='openPulls',result={{id='c0_0',level=1,up=true}}};check(P.read(p,0).reply.result[1].up,'valid pack')
check(P.read({rejected=true,reply={id=1,ok=false,error={}}},0).reply.error=='Please try again','error text validation')
check(P.read({fatal={}},0)==nil,'fatal wrong type rejected')
check(P.read({fatal='unavailable'},0).fatal=='unavailable','fatal text preserved')
print('PASS '..count..' client packet envelope, per-element arrays, preferences, replies, offline gain, drone and text checks')
