-- Manual port of frozen web/src/game.js. Indices are 1-based internally; card IDs
-- and v9 save fields retain the web schema. No services, network or UI in this module.
local Decimal = require(if script then script.Parent.Decimal else './src/Decimal')
local C = require(if script then script.Parent.Catalog else './src/Catalog')
local G = {Decimal=Decimal,D=Decimal.new,NT=8,TIERS=12,ENERGY=1,DIRT=2,ORE=3,SI=4,CHIP=5,COMP=6,AI=7,SPACE=8}
for k,v in pairs(C) do G[k]=v end
local D=G.D
local function pw(b,e) return D(b):pow(e) end
local function fix(v) return D(v):max(0) end
local function num(v,d) return if type(v)=='number' and v==v and v>=0 and v<math.huge then v else d or 0 end
local function int(v) return math.floor(num(v)) end
local function obj(v) return if type(v)=='table' then v else {} end
local function grid(v) local a={}; for i=1,8 do a[i]=table.create(12,v) end; return a end
local function count(t) local n=0; for _ in pairs(t or {}) do n+=1 end; return n end
local function sum(a) local n=0; for _,v in ipairs(a) do n+=v end; return n end
local function contains(a,v) return table.find(a or {},v)~=nil end
G.now=function() return os.time()*1000 end
G.CYCLES={1,3,8,20,45,90,150,240,360,540,800,1200}
G.TAB_BASE={4,200,3e7,1e15,1e23,1e33,1e44,1e52}
G.TAB_AT={0,20,3e6,1e14,1e22,1e32,1e43}
G.TIER_STEP=12; G.CHAIN_IN=2; G.SPACE_INTEL=1e6
G.PULLS_PER_STEP=20; G.PULL_BASE=2; G.PULL_GROWTH=1.07
G.PACK_SIZE=3; G.RARE_CHANCE=.15; G.NEW_BIAS=.6; G.MAX_CARD_LEVEL=20; G.FIRST_CARD='c0_0'; G.LEGACY_SOFT=100
G.AD_GAP_MS=60000; G.AD_BOOST_SEC=14400; G.AD_BOOST_CAP=43200; G.FREE_RESEARCH_MS=1800000; G.OFFLINE_AD_MIN=120; G.DRILL_CD=600
G.DRONE={ad={mult=5,sec=600},free={mult=2,sec=60}}
G.CARD={}; for _,c in ipairs(G.CARDS) do G.CARD[c.id]=c end
local treeBy,achBy={},{}
for _,v in ipairs(G.TREE) do treeBy[v.id]=v end
for _,v in ipairs(G.ACHIEVEMENTS) do achBy[v.id]=v end
function G.newState()
 local cur=table.create(8,D(0)); cur[1]=D(10)
 return {v=9,cur=cur,earned=table.create(8,D(0)),units=grid(D(0)),bought=grid(0),mastered=grid(false),prog=grid(0),seen=grid(false),
  tabSeen=table.create(8,false),eup=table.create(8,0),found={},research=0,legacy=D(0),legacyTotal=D(0),prestiges=0,
  power=0,clock=0,t=G.now(),adEnd=0,droneEnd=0,droneMult=1,lastAd=0,freeResearchAt=0,
  pw={},sensor=table.create(8,false),sensorOn=table.create(8,false),sensorAcc=0,tierSeen=grid(0),xp=0,packs=0,cards={},autoAcc=0,run=grid(false)}
end
function G.treeLvl(s,id) return (s.tree or {})[id] or 0 end
function G.cardId(i,k) return 'c'..(i-1)..'_'..(k-1) end
function G.levelOf(n) return math.min(20,math.floor((math.sqrt(8*n+1)-1)/2+1e-9)) end
function G.copiesFor(l) return l*(l+1)/2 end
function G.cardLevel(s,id) return G.levelOf((s.cards or {})[id] or 0) end
function G.isMaxed(s,id) return G.cardLevel(s,id)>=20 end
function G.costR(k) return math.min(1.15,1.07+.01*(k-1)) end
function G.msReached(s,m) return s.earned[m.i]:gte(m.at) end
local function msProd(s,kind,k)
 local m=D(1); for _,x in ipairs(G.MILESTONES) do if x.kind==kind and (k==nil or x.k==k) and G.msReached(s,x) then m=m:mul(x.mult) end end; return m
end
function G.brickMult(_s) return D(1) end
function G.costMult(s) return msProd(s,'cost') end
function G.genMult(s,k) return msProd(s,'gen',k) end
function G.baseCost(s,i,k) return pw(12,k-1):mul(G.TAB_BASE[i]):mul(G.costMult(s)) end
function G.unitCost(s,i,k) return G.baseCost(s,i,k):mul(pw(G.costR(k),s.bought[i][k])) end
function G.costN(s,i,k,n)
 if n<=0 then return D(0) end
 local r=G.costR(k); return G.unitCost(s,i,k):mul(pw(r,n):sub(1)):div(r-1)
end
function G.maxAfford(s,i,k,money)
 money=D(money or s.cur[1]); local first,r=G.unitCost(s,i,k),G.costR(k)
 if money:lt(first) then return 0 end
 local n=math.max(0,math.floor(money:mul(r-1):div(first):add(1):log10()/math.log10(r)))
 while n>0 and G.costN(s,i,k,n):gt(money) do n-=1 end
 while G.costN(s,i,k,n+1):lte(money) do n+=1 end
 return n
end
local function founder(s,i,k)
 if s.units[i][k]:lt(10) then return end
 local id=G.cardId(i,k)
 if (s.cards[id] or 0)>0 then return end
 s.cards[id]=1
 s.pulls=s.pulls or {}
 table.insert(s.pulls,{id=id,up=true,level=1})
 if #s.pulls>200 then table.remove(s.pulls,1) end
end
function G.buy(s,i,k,want)
 if not G.canBuy(s,i,k) then return 0 end
 local mx=G.maxAfford(s,i,k); want=want or 1
 local n=if want==math.huge then mx else math.min(math.floor(tonumber(want) or 0),mx)
 if n<=0 then return 0 end
 s.cur[1]=fix(s.cur[1]:sub(G.costN(s,i,k,n))); s.bought[i][k]+=n; s.units[i][k]=s.units[i][k]:add(n); founder(s,i,k); return n
end
function G.chainIn(s,i) return 2*.8^G.cardLevel(s,'l'..(i-1)) end
function G.chainSrc(i) return if i>2 and i<=8 then i-1 else -1 end
function G.isStarved(s,i) return not not (s.starved or {})[i] end
function G.perCycle() return 1 end
function G.msStep(s) return if G.treeLvl(s,'speed20')>0 then 20 else 25 end
function G.tierLevel(s,i,k)
 local u,st=D(s.units[i][k]),G.msStep(s); if u:lt(st) then return 0 end
 return math.floor(u:div(st):log10()/math.log10(2)+1e-9)+1
end
function G.nextMilestone(s,i,k) return pw(2,G.tierLevel(s,i,k)):mul(G.msStep(s)) end
function G.tierProgress(s,i,k)
 local u,st,t=D(s.units[i][k]),G.msStep(s),G.tierLevel(s,i,k)
 if t==0 then return math.min(1,u:div(st):toNumber()) end
 return math.clamp(u:div(st):log10()/math.log10(2)-(t-1),0,1)
end
function G.pendingXP(s,i,k) return math.max(0,G.tierLevel(s,i,k)-s.tierSeen[i][k]) end
function G.totalPending(s) local n=0; for i=1,8 do for k=1,12 do n+=G.pendingXP(s,i,k) end end; return n end
function G.claimXP(s,i,k) local n=G.pendingXP(s,i,k); if n>0 then s.xp=(s.xp or 0)+n; s.tierSeen[i][k]+=n end; return n end
function G.claimAllXP(s) local n=0; for i=1,8 do for k=1,12 do n+=G.claimXP(s,i,k) end end; return n end
function G.pullCost(s) return math.ceil(2*1.07^(s.pullsTotal or 0)) end
function G.readyPulls(s)
 local x,n,p=s.xp or 0,0,s.pullsTotal or 0
 while n<20 and x>=math.ceil(2*1.07^p) do x-=math.ceil(2*1.07^p); p+=1; n+=1 end
 return if G.poolSize(s)>0 then n else 0
end
function G.speedLevel(s,i,k)
 local card=math.max(0,G.cardLevel(s,G.cardId(i,k))-1)
 if not s.mastered[i][k] then return card end
 -- Halve the 30s cycle limit on each return through reset five.
 return card+math.max(1,math.ceil(math.log(G.CYCLES[k]/30,2))+math.min(4,s.prestiges-1))
end
function G.isAuto(s,i,k) return s.allAuto==true or s.mastered[i][k] or G.cardLevel(s,G.cardId(i,k))>=1 end
function G.isRunning(s,i,k) return G.isAuto(s,i,k) or not not (s.run and s.run[i] and s.run[i][k]) end
function G.startCycle(s,i,k)
 if G.isAuto(s,i,k) or not D(s.units[i][k]):gte(1) then return false end
 s.run=s.run or grid(false); s.run[i][k]=true; return true
end
function G.cycleTime(s,i,k) return G.CYCLES[k]/2^G.speedLevel(s,i,k) end
G.ENERGY_REQ={[3]={i=2,k=1,n=50},[4]={i=2,k=2,n=25},[5]={i=2,k=3,n=10},[6]={i=3,k=1,n=50},[7]={i=3,k=2,n=25},[8]={i=4,k=1,n=50},[9]={i=6,k=1,n=50},[10]={i=7,k=1,n=50},[11]={i=8,k=1,n=25},[12]={i=8,k=2,n=10}}
function G.unitReq(i,k)
 if i==1 then return G.ENERGY_REQ[k] end
 if i==8 then return nil end
 for _,w in ipairs({'Orbital','Lunar','Moon','Asteroid','Belt','Zero-G','Dyson','Stellar','Planet','Matrioshka','Galactic'}) do
  if string.find(G.TABS[i].units[k],w,1,true) then return {tab=8} end
 end
 if k>=11 then return {tab=8} end
 if k>=9 and i<7 then return {tab=7} end
 return nil
end
function G.tabUnlocked(s,i)
 if i==1 or s.tabSeen[i] then return true end
 local ok=i==8 and (contains(s.found,'space') or s.earned[7]:gte(1e6))
 if ok then s.tabSeen[i]=true end; return not not ok
end
function G.nextTab(s) for i=1,8 do if not G.tabUnlocked(s,i) then return i end end; return -1 end
function G.unitVisible(s,i,k)
 if not G.tabUnlocked(s,i) then return false end
 if k==1 or s.seen[i][k] then return true end
 if s.units[i][k-1]:gt(0) then s.seen[i][k]=true end; return s.seen[i][k]
end
function G.reqKnown(s,r) return not r or (if r.tab then G.tabUnlocked(s,r.tab) or G.nextTab(s)==r.tab else G.tabUnlocked(s,r.i) and G.unitVisible(s,r.i,r.k)) end
function G.reqMet(s,r) return not r or (if r.tab then G.tabUnlocked(s,r.tab) else s.units[r.i][r.k]:gte(r.n)) end
function G.unitUnlocked(s,i,k) return s.mastered[i][k] or G.reqMet(s,G.unitReq(i,k)) end
function G.canBuy(s,i,k) return G.unitVisible(s,i,k) and G.unitUnlocked(s,i,k) end
function G.unlockCost(s,i) return D(G.TAB_AT[i]):mul(50):mul(G.costMult(s)) end
function G.canUnlock(s,i) return i>1 and i<8 and not s.tabSeen[i] and G.tabUnlocked(s,i-1) and s.cur[1]:gte(G.unlockCost(s,i)) end
function G.unlockTab(s,i,_rng)
 if not G.canUnlock(s,i) then return nil end
 s.cur[1]=fix(s.cur[1]:sub(G.unlockCost(s,i))); s.tabSeen[i]=true
 local id=if count(s.cards)==0 then G.FIRST_CARD else G.cardId(i,1)
 local b=G.cardLevel(s,id); s.cards[id]=(s.cards[id] or 0)+1
 return {{id=id,up=G.cardLevel(s,id)>b,level=G.cardLevel(s,id)}}
end
function G.eupCost(s,i) local n=s.eup[i]; return pw(10,n^3+2*n):mul(5) end
function G.buyEup(s,i)
 if i==1 or not G.tabUnlocked(s,i) or s.cur[i]:lt(G.eupCost(s,i)) then return false end
 s.cur[i]=fix(s.cur[i]:sub(G.eupCost(s,i))); s.eup[i]+=1; return true
end
function G.eupMult(s) return pw(2,sum(s.eup)) end
function G.bonus(s) if not s.bonus then s.bonus={unit=grid(D(1)),tab=table.create(8,D(1)),all=D(1),energy=D(1)} end; return s.bonus end
function G.buffLeft(s,id) return math.max(0,((s.buffs or {})[id] or 0)-(s.clock or 0)) end
function G.cooldownLeft(s,id) return math.max(0,((s.cd or {})[id] or 0)-(s.clock or 0)) end
function G.energyParts(s) return {milestones=msProd(s,'energy'),upgrades=G.eupMult(s),research=G.bonus(s).energy,surge=D(if G.buffLeft(s,'surge')>0 then 5 else 1)} end
function G.energyMult(s) local p=G.energyParts(s); return p.milestones:mul(p.upgrades):mul(p.research):mul(p.surge) end
function G.treeMult(s,i) return pw(2,G.treeLvl(s,'compound')):mul(pw(3,G.treeLvl(s,'m_'..G.TABS[i].id))) end
function G.eurekaMult(s) return pw(1.25,G.treeLvl(s,'eureka')) end
function G.legacyEff(l) return if l<=100 then l else 100*(1+math.log(l/100)) end
function G.prestigeMult(s) local l=G.legacyEff(math.max(0,D(s.legacyTotal):toNumber())); return pw(1.02,l):mul(1+.25*l) end
function G.achMult(s) local n=0; for id in pairs(s.ach or {}) do if achBy[id] then n+=1 end end; return D(1+.02*n) end
function G.powerLvl(s,id) return (s.pw or {})[id] or 0 end
function G.luckyChance(s) return math.min(.5,.02*G.powerLvl(s,'micro')) end
function G.luckyMult(s) return D(1+9*G.luckyChance(s)) end
function G.dcMult(s) return 1+.25*G.powerLvl(s,'dc') end
function G.adBoostLeft(s) return math.max(0,(s.adEnd or 0)-(s.clock or 0)) end
function G.droneLeft(s) return math.max(0,(s.droneEnd or 0)-(s.clock or 0)) end
function G.adMult(s) return D((if G.adBoostLeft(s)>0 then 2 else 1)*(if G.droneLeft(s)>0 then s.droneMult or 1 else 1)) end
function G.rateParts(s,i,k)
 local b=G.bonus(s)
 return {unit=b.unit[i][k],tab=b.tab[i],all=b.all,legacy=G.prestigeMult(s),tree=if s.research>0 then G.treeMult(s,i):mul(G.eurekaMult(s)) else G.treeMult(s,i),ach=G.achMult(s),ad=G.adMult(s),lucky=G.luckyMult(s),fork=D(if i==7 and G.buffLeft(s,'fork')>0 then 3 else 1),gen=if i==1 then G.genMult(s,k) else D(1),energy=if i==1 and k==1 then G.energyMult(s) else D(1)}
end
function G.unitMult(s,i,k)
 local p=G.rateParts(s,i,k); local m=D(1)
 -- Explicit source order avoids unordered table multiplication drift.
 for _,key in ipairs({'unit','tab','all','legacy','tree','ach','ad','lucky','fork','gen','energy'}) do m=m:mul(p[key]) end; return m
end
function G.ratePerSec(s,i,k,m) return s.units[i][k]:floor():mul(m or G.unitMult(s,i,k)):mul(pw(2,G.speedLevel(s,i,k))):div(G.CYCLES[k]) end
function G.energyCap(s) return pw(1e3,(s.prestiges or 0)+2*G.treeLvl(s,'ceiling')):mul(1e18) end
function G.softcap(s,raw) local c=G.energyCap(s); return if raw:lte(c) then raw else c:mul(raw:div(c):sqrt()) end
function G.rawEnergyRate(s) return G.ratePerSec(s,1,1) end
function G.energyRate(s) return G.softcap(s,G.rawEnergyRate(s)) end
function G.capped(s) return G.rawEnergyRate(s):gt(G.energyCap(s)) end
function G.resRate(s,i) return G.ratePerSec(s,i,1) end
local flavors={'Grid','Excavation','Metallurgy','Purification','Lithography','Cooling','Alignment','Warp'}
function G.rollBreakthrough(s,rng)
 rng=rng or math.random; local r=rng(); local vis={}
 for i=1,8 do if G.tabUnlocked(s,i) then table.insert(vis,i) end end
 local function pick(a) return a[math.floor(rng()*#a)+1] end
 if not contains(s.found,'space') and s.research>=3 and r<.25 then return {kind='space',name='Space Travel',desc='Unlocks the Space tab'} end
 if r<.55 then local i=pick(vis); local k=math.floor(rng()*12)+1; local m=pick({2,2,3,5}); return {kind='unit',i=i,k=k,mult=m,name=flavors[i]..' breakthrough',desc=G.TABS[i].units[k]..' output x'..m} end
 if r<.8 then local i=pick(vis); local m=pick({1.5,2,2}); return {kind='tab',i=i,mult=m,name=G.TABS[i].cur..' paradigm shift',desc='Everything in the '..G.TABS[i].cur..' tab x'..m} end
 if r<.92 then return {kind='energy',mult=2,name='Room-temp superconductor',desc='⚡ production x2'} end
 return {kind='all',mult=1.5,name='Scaling law',desc='All production x1.5'}
end
function G.applyBreakthrough(s,b)
 local B=G.bonus(s)
 if b.kind=='space' and not contains(s.found,'space') then table.insert(s.found,'space') end
 if b.kind=='unit' then B.unit[b.i][b.k]=B.unit[b.i][b.k]:mul(b.mult) end
 if b.kind=='tab' then B.tab[b.i]=B.tab[b.i]:mul(b.mult) end
 if b.kind=='energy' then B.energy=B.energy:mul(b.mult) end
 if b.kind=='all' then B.all=B.all:mul(b.mult) end
 s.research+=1; s.history=s.history or {}; table.insert(s.history,1,b.name..': '..b.desc)
 if #s.history>50 then table.remove(s.history) end
 s.bt=s.bt or {}; table.insert(s.bt,{kind=b.kind,i=b.i,k=b.k,mult=b.mult,text=b.desc,n=s.research})
end
function G.researchCost(s) return pw(3,s.research):mul(1e3):mul(if G.treeLvl(s,'cheapR')>0 then .5 else 1):mul(pw(.7,G.treeLvl(s,'fastR'))) end
function G.research(s,rng)
 if not G.tabUnlocked(s,7) or s.cur[7]:lt(G.researchCost(s)) then return nil end
 s.cur[7]=fix(s.cur[7]:sub(G.researchCost(s))); local b=G.rollBreakthrough(s,rng); G.applyBreakthrough(s,b); return b
end
function G.breakthroughsFor(s,i) local a={}; for _,b in ipairs(s.bt or {}) do if b.i==i or b.kind=='all' or (i==1 and b.kind=='energy') then table.insert(a,b) end end; return a end
function G.prestigeGain(s) return D(math.floor(10*D((s.earned or {})[7]):div(1e4):add(1):log10())+math.floor(D((s.earned or {})[1]):div(1e12):add(1):log10())) end
function G.startEnergy(s) return pw(10,G.treeLvl(s,'seed')):mul(if G.treeLvl(s,'head')>0 then 1000 else 10) end
function G.applyHeadStart(s) if not s.headApplied then s.cur[1]=s.cur[1]:max(G.startEnergy(s)); s.headApplied=true end end
function G.prestige(s)
 local gain=G.prestigeGain(s); if gain:lt(1) then return false end
 local f=G.newState(); f.legacy=D(s.legacy):add(gain); f.legacyTotal=D(s.legacyTotal):add(gain); f.prestiges=(s.prestiges or 0)+1
 for _,k in ipairs({'tree','ach','cards'}) do f[k]=table.clone(s[k] or {}) end
 for _,k in ipairs({'xp','packs','pullsTotal','lastAd','freeResearchAt'}) do f[k]=s[k] or 0 end
 f.adEnd=G.adBoostLeft(s); f.droneEnd=G.droneLeft(s); f.droneMult=s.droneMult or 1
 -- Restore types without replaying purchase or unlock rewards.
 for i=1,8 do
  if not G.tabUnlocked(s,i) then continue end
  f.tabSeen[i]=true
  f.sensor[i]=s.sensor[i]
  f.sensorOn[i]=s.sensor[i] and s.sensorOn[i]
  for k=1,12 do
   if s.mastered[i][k] or s.bought[i][k]>0 then
    f.mastered[i][k]=true
    f.seen[i][k]=true
    f.units[i][k]=D(1)
   end
  end
 end
 G.applyHeadStart(f); table.clear(s); for k,v in pairs(f) do s[k]=v end; return true
end
local treePrices={head={2,1},speed20={8,1},power={2,2},cheapR={5,1},compound={10,10},eureka={50,12},grid2={20,7},offline={15,4},fastR={30,5},ceiling={10,4},seed={6,8}}
for i,t in ipairs(G.TABS) do treePrices['m_'..t.id]={5*2^(i-1),6} end
function G.treeCost(s,id) local p=treePrices[id]; return pw(p[2],G.treeLvl(s,id)):mul(p[1]) end
function G.buyTree(s,id)
 local n=treeBy[id]; if not n or G.treeLvl(s,id)>=n.max then return false end
 local cost=G.treeCost(s,id); if D(s.legacy):lt(cost) then return false end
 s.legacy=D(s.legacy):sub(cost); s.tree=s.tree or {}; s.tree[id]=G.treeLvl(s,id)+1
 if id=='head' or id=='seed' then s.headApplied=false; G.applyHeadStart(s) end; return true
end
function G.buyAllTree(s)
 local n=0
 while true do
  local best,cost=nil,nil
  for _,t in ipairs(G.TREE) do if G.treeLvl(s,t.id)<t.max then local c=G.treeCost(s,t.id); if c:lte(D(s.legacy)) and (not cost or c:lt(cost)) then best=t.id; cost=c end end end
  if not best or not G.buyTree(s,best) then return n end; n+=1; if n>5000 then return n end
 end
end
function G.powerCap(s) return math.floor((100+50*G.treeLvl(s,'power'))*G.dcMult(s)) end
function G.powerRate(s) return if G.tabUnlocked(s,6) then .2*s.cur[6]:add(1):log10()*1.5^G.treeLvl(s,'grid2')*G.dcMult(s) else 0 end
function G.useAbility(s,id)
 local a=nil; for _,v in ipairs(G.ABILITIES) do if v.id==id then a=v end end
 if not a or (s.power or 0)<a.cost or G.cooldownLeft(s,id)>0 then return false end
 s.power-=a.cost; s.abilitiesUsed=(s.abilitiesUsed or 0)+1
 if id=='overclock' then local c0=s.clock or 0; for _=1,60 do G.tick(s,5) end; s.clock=c0
 else s.buffs=s.buffs or {}; s.buffs[id]=(s.clock or 0)+a.dur end
 s.cd=s.cd or {}; s.cd[id]=(s.clock or 0)+a.cd; return true
end
local ownAchievements={campfire=1,wheel=2,coal=3,nuclear=7,solar=8,fusion=9,antimatter=10,dyson=11,stellar=12}
local holdAchievements={e1m=1e6,e1b=1e9,e1t=1e12,e1qi=1e18}
local earnedAchievements={dirt=2,ore=3,si=4,chip=5,comp=6,intel=7}
local function achTest(s,id)
 if ownAchievements[id] then return s.units[1][ownAchievements[id]]:gte(1) end
 if holdAchievements[id] then return s.cur[1]:gte(holdAchievements[id]) end
 if earnedAchievements[id] then return s.earned[earnedAchievements[id]]:gte(1) end
 if id=='comp1m' then return s.earned[6]:gte(1e6) end
 if id=='speed' or id=='speed8' then for i=1,8 do for k=1,12 do if G.tierLevel(s,i,k)>=(if id=='speed' then 1 else 8) then return true end end end; return false end
 if id=='eup' or id=='eup10' then return sum(s.eup)>=(if id=='eup' then 1 else 10) end
 if id=='mile5' then local n=0; for _,m in ipairs(G.MILESTONES) do if G.msReached(s,m) then n+=1 end end; return n>=5 end
 if id=='research1' or id=='research10' or id=='research25' then return s.research>=tonumber(string.sub(id,9)) end
 if id=='space' then return G.tabUnlocked(s,8) end
 if id=='units1m' then local n=D(0); for _,r in ipairs(s.units) do for _,u in ipairs(r) do n=n:add(u) end end; return n:gte(1e6) end
 if id=='ability' or id=='ability25' then return (s.abilitiesUsed or 0)>=(if id=='ability' then 1 else 25) end
 if id=='prestige' or id=='prestige5' then return (s.prestiges or 0)>=(if id=='prestige' then 1 else 5) end
 if id=='tree' then return count(s.tree)>=1 end
 return false
end
function G.checkAchievements(s)
 local fresh={}; if s.noAch then return fresh end
 for _,a in ipairs(G.ACHIEVEMENTS) do if not (s.ach or {})[a.id] and achTest(s,a.id) then s.ach=s.ach or {}; s.ach[a.id]=G.now(); table.insert(fresh,a); s.toasts=s.toasts or {}; table.insert(s.toasts,a.id) end end
 return fresh
end
function G.unstick(s)
 for _,r in ipairs(s.units) do for _,v in ipairs(r) do if v:gt(0) then return end end end
 local cost=G.unitCost(s,1,1); if s.cur[1]:lt(cost) then s.cur[1]=cost end
end
local function settle(s)
 for j=1,8 do s.cur[j]=fix(s.cur[j]); s.earned[j]=fix(s.earned[j]); for k=1,12 do s.units[j][k]=fix(s.units[j][k]) end end
 for i=1,8 do G.tabUnlocked(s,i) end; G.unstick(s); G.checkAchievements(s)
end
local function produce(s,i,dt)
 local b=G.rateParts(s,i,1)
 local shared=b.tab:mul(b.all):mul(b.legacy):mul(b.tree):mul(b.ach):mul(b.ad):mul(b.lucky):mul(b.fork)
 for k=12,1,-1 do
  local u=s.units[i][k]:floor()
  if not u:gt(0) then s.prog[i][k]=0; continue end
  local auto=G.isAuto(s,i,k)
  if not auto and not (s.run and s.run[i] and s.run[i][k]) then continue end
  local cyc=pw(2,G.speedLevel(s,i,k)):mul(dt):div(G.CYCLES[k]):add(s.prog[i][k])
  if not auto and cyc:gte(1) then cyc=D(1); s.run[i][k]=false end
  local whole
  if cyc:lt(1e15) then local cn=cyc:toNumber(); whole=math.floor(cn); s.prog[i][k]=cn-whole else whole=cyc:floor(); s.prog[i][k]=0 end
  if not D(whole):gt(0) then continue end
  local m=shared:mul(G.bonus(s).unit[i][k])
  if i==1 then m=m:mul(G.genMult(s,k)); if k==1 then m=m:mul(G.energyMult(s)) end end
  local out=u:mul(m):mul(whole)
  if out:lt(1e15) then local f=out:toNumber()+(s.carry and s.carry[i][k] or 0); local w=math.floor(f+1e-9); s.carry=s.carry or grid(0); s.carry[i][k]=f-w; out=D(w) else out=out:floor() end
  if k==1 and i==1 then
   local raw=G.rawEnergyRate(s); local f=if raw:gt(0) then G.softcap(s,raw):div(raw) else D(1)
   local made=out:mul(f); s.cur[i]=s.cur[i]:add(made); s.earned[i]=s.earned[i]:add(made); continue
  end
  if k==1 then
   local made=out; local src=G.chainSrc(i)
   if src>=1 then local ci=G.chainIn(s,i); local can=s.cur[src]:div(ci):floor(); s.starved=s.starved or {}; s.starved[i]=made:gt(can); if made:gt(can) then made=can end; s.cur[src]=fix(s.cur[src]:sub(made:mul(ci))) end
   s.cur[i]=s.cur[i]:add(made); s.earned[i]=s.earned[i]:add(made)
  else s.units[i][k-1]=s.units[i][k-1]:add(out) end
 end
 -- Start new automation on the next step, after this cascade.
 for k=1,11 do founder(s,i,k) end
end
function G.autoBuyOnce(s,i)
 local budget=s.cur[1]:mul(.1)
 for k=12,1,-1 do
  if G.canBuy(s,i,k) and G.unitCost(s,i,k):lte(budget) then return G.buy(s,i,k,1) end
 end
 return 0
end
local function autoBuy(s,dt)
 if not s.sensor or not table.find(s.sensor,true) then s.sensorAcc=0; return end
 s.sensorAcc=(s.sensorAcc or 0)+dt; local n=math.min(60,math.floor(s.sensorAcc)); s.sensorAcc-=math.floor(s.sensorAcc)
 for _=1,n do for i=1,8 do if s.sensor[i] and s.sensorOn[i] and G.tabUnlocked(s,i) then G.autoBuyOnce(s,i) end end end
end
function G.tick(s,dt)
 dt=math.max(0,tonumber(dt) or 0); if dt==math.huge or dt~=dt then return end
 local edge=math.huge
 for _,left in ipairs({G.adBoostLeft(s),G.droneLeft(s)}) do if left>1e-3 and left<dt then edge=math.min(edge,left) end end
 if edge<dt then G.tick(s,edge); G.tick(s,dt-edge); return end
 s.power=math.min(G.powerCap(s),(s.power or 0)+G.powerRate(s)*dt)
 for i=1,8 do if G.tabUnlocked(s,i) then produce(s,i,dt) end end
 s.clock=(s.clock or 0)+dt; autoBuy(s,dt); settle(s)
end
function G.catchUp(s,now)
 now=now or G.now(); local dt=math.max(0,math.min((now-(if s.t and s.t~=0 then s.t else now))/1000,(8+4*G.treeLvl(s,'offline'))*3600))
 local stepMax=math.max(1,dt/5000); local sec,e0=dt,s.earned[1]
 while dt>0 do local step=math.min(dt,stepMax); G.tick(s,step); dt-=step end
 s.t=now; local gain=fix(s.earned[1]:sub(e0)); s.offline=if sec>=120 and gain:gt(0) then {sec=sec,gain=gain} else nil; return {sec=sec,gain=gain}
end
-- These pure reward functions exist for parity fixtures only. The server protocol
-- deliberately exposes NO ad/reward endpoint without a verified real provider.
function G.addAdBoost(s) local left=G.adBoostLeft(s); if left>=43200 then return false end; s.adEnd=(s.clock or 0)+math.min(43200,left+14400); return true end
function G.droneReward(s,kind)
 local d=G.DRONE[kind]; if not d then return false end; local left=G.droneLeft(s)
 s.droneMult=if left>0 then math.max(s.droneMult or 1,d.mult) else d.mult; s.droneEnd=(s.clock or 0)+math.max(left,d.sec); return true
end
function G.adCooldown(s,now) return math.clamp((s.lastAd or 0)+60000-(now or G.now()),0,60000) end
function G.adReady(s,now) return G.adCooldown(s,now)==0 end
function G.markAd(s,now) if not G.adReady(s,now) then return false end; s.lastAd=now or G.now(); return true end
function G.claimOffline(s,watched)
 local o=s.offline; s.offline=nil; if not o or not watched then return D(0) end
 local extra=o.gain:mul(2); s.cur[1]=s.cur[1]:add(extra); s.earned[1]=s.earned[1]:add(extra); return extra
end
function G.freeResearchLeft(s,now) return math.clamp((s.freeResearchAt or 0)+1800000-(now or G.now()),0,1800000) end
function G.freeResearch(s,now,rng)
 now=now or G.now(); if not G.tabUnlocked(s,7) or G.freeResearchLeft(s,now)>0 then return nil end
 s.freeResearchAt=now; local b=G.rollBreakthrough(s,rng); G.applyBreakthrough(s,b); return b
end
function G.powerCost(s,id) return pw(10,G.powerLvl(s,id)):mul(G.POWERS[id].base) end
function G.buyPower(s,id,rng)
 local p=G.POWERS[id]; if not p or not G.tabUnlocked(s,p.tab) or G.powerLvl(s,id)>=p.max then return false end
 local c=G.powerCost(s,id); if s.cur[p.tab]:lt(c) then return false end
 s.cur[p.tab]=fix(s.cur[p.tab]:sub(c)); s.pw=s.pw or {}; s.pw[id]=G.powerLvl(s,id)+1
 if id=='brick' then G.pullCard(s,rng) end; return true
end
function G.drillCost(s) return pw(10,G.powerLvl(s,'drill')):mul(100) end
function G.drillSec(s) return 1800+600*G.powerLvl(s,'drill') end
function G.useDrill(s,i)
 if not G.tabUnlocked(s,3) or not G.tabUnlocked(s,i) or G.cooldownLeft(s,'drill')>0 then return false end
 local c=G.drillCost(s); if s.cur[3]:lt(c) then return false end
 s.cur[3]=fix(s.cur[3]:sub(c)); local sec=G.drillSec(s); for _=1,60 do produce(s,i,sec/60) end
 s.cd=s.cd or {}; s.cd.drill=(s.clock or 0)+600; settle(s); return true
end
function G.sensorCount(s) local n=0; for _,v in ipairs(s.sensor or {}) do if v then n+=1 end end; return n end
function G.sensorCost(s) return pw(100,G.sensorCount(s)):mul(1e3) end
function G.buySensor(s,i)
 if not G.tabUnlocked(s,4) or not G.tabUnlocked(s,i) or (s.sensor and s.sensor[i]) then return false end
 local c=G.sensorCost(s); if s.cur[4]:lt(c) then return false end
 s.cur[4]=fix(s.cur[4]:sub(c)); s.sensor[i]=true; s.sensorOn[i]=true; return true
end
function G.toggleSensor(s,i) if not (s.sensor and s.sensor[i]) then return false end; s.sensorOn[i]=not s.sensorOn[i]; return true end
function G.cardPool(s)
 local common,rare={},{}
 for _,c in ipairs(G.CARDS) do
  if not G.isMaxed(s,c.id) then
   if c.rarity=='common' and G.unitVisible(s,c.i,c.k) then table.insert(common,c)
   elseif c.rarity=='rare' and G.tabUnlocked(s,c.i) then table.insert(rare,c) end
  end
 end; return {common=common,rare=rare}
end
function G.poolSize(s) local p=G.cardPool(s); return #p.common+#p.rare end
local function filtered(a,p) local out={}; for _,v in ipairs(a) do if p(v) then table.insert(out,v) end end; return out end
local function drawCard(s,rng,seen,modern)
 rng=rng or math.random; local id
 if modern and (s.cards[G.FIRST_CARD] or 0)==0 then id=G.FIRST_CARD
 else
  local pool=G.cardPool(s); local common,rare=pool.common,pool.rare
  local uc=filtered(common,function(c) return not seen[c.id] end); local ur=filtered(rare,function(c) return not seen[c.id] end)
  if #uc>0 or #ur>0 then common,rare=uc,ur end
  local fresh=if modern then filtered(common,function(c) return not s.cards[c.id] end) else {}
  local rolledRare=#rare>0 and rng()<.15
  local list=if rolledRare or #common==0 then rare elseif #fresh>0 and rng()<.6 then fresh else common
  if #list==0 then return nil end; id=list[math.floor(rng()*#list)+1].id
 end
 local before=G.cardLevel(s,id); s.cards=s.cards or {}; s.cards[id]=(s.cards[id] or 0)+1
 local g={id=id,up=G.cardLevel(s,id)>before,level=G.cardLevel(s,id)}
 if modern then s.pulls=s.pulls or {}; table.insert(s.pulls,g); if #s.pulls>200 then table.remove(s.pulls,1) end end; return g
end
function G.pullCard(s,rng) return drawCard(s,rng,{},true) end
local function drawPack(s,rng,modern)
 local seen,got={},{}
 for _=1,3 do local g=drawCard(s,rng,seen,modern); if not g then break end; seen[g.id]=true; table.insert(got,g) end; return got
end
function G.openPulls(s,rng)
 local got={}; for _=1,20 do if (s.xp or 0)<G.pullCost(s) or G.poolSize(s)==0 then break end
  s.xp-=G.pullCost(s); s.pullsTotal=(s.pullsTotal or 0)+1; for _,g in ipairs(drawPack(s,rng,true)) do table.insert(got,g) end
 end; return got
end
function G.packCost(s) return math.floor(10*1.35^(s.packs or 0)) end
function G.openPack(s,rng)
 local c=G.packCost(s); if (s.xp or 0)<c or #G.cardPool(s).common==0 then return nil end
 s.xp-=c; s.packs=(s.packs or 0)+1; return drawPack(s,rng,false)
end
function G.adPack(s,rng) return drawPack(s,rng,true) end

-- Save boundaries: allowlisted shape, every nested element validated. Transient
-- pulls/offline/toasts and client/debug flags never enter durable state.
local function rows(a,f,d)
 a=obj(a); local result={}; for i=1,8 do result[i]={}; local row=obj(a[i]); for k=1,12 do result[i][k]=f(if row[k]==nil then d else row[k]) end end; return result
end
local function arr(a,f) a=obj(a); local out={}; for i=1,8 do out[i]=f(a[i]) end; return out end
local function boolean(x) return x==true or (type(x)=='number' and x~=0 and x==x) or (type(x)=='string' and x~='') or type(x)=='table' end
local function cleanLevels(raw,defs)
 raw=obj(raw); local out={}; for _,x in ipairs(defs) do local n=int(raw[x.id]); if n>0 then out[x.id]=math.min(n,x.max or math.huge) end end; return out
end
local function cleanAch(raw)
 local out={}; raw=obj(raw); for _,a in ipairs(G.ACHIEVEMENTS) do if boolean(raw[a.id]) then out[a.id]=num(raw[a.id],1) end end; return out
end
local function cleanTimers(raw,ids)
 raw=obj(raw); local out={}; for _,id in ipairs(ids) do if raw[id]~=nil then out[id]=num(raw[id]) end end; return out
end
function G.load(raw)
 local s=G.newState(); if type(raw)~='table' or raw.v~=9 then return s end
 s.cur=arr(raw.cur,fix); s.earned=arr(raw.earned,fix); s.units=rows(raw.units,fix,0); s.bought=rows(raw.bought,int,0)
 s.prog=rows(raw.prog,function(v) return math.min(.999999,num(v)) end,0); s.seen=rows(raw.seen,boolean,false); s.tabSeen=arr(raw.tabSeen,boolean); s.eup=arr(raw.eup,int)
 s.found={}; for _,v in ipairs(obj(raw.found)) do if v=='space' then table.insert(s.found,v) end end
 s.research=int(raw.research); s.legacy=fix(raw.legacy); s.legacyTotal=fix(raw.legacyTotal):max(s.legacy); s.prestiges=int(raw.prestiges)
 if s.prestiges>0 then s.mastered=rows(raw.mastered,function(v) return v==true end,false) end
 s.tree=cleanLevels(raw.tree,G.TREE); s.ach=cleanAch(raw.ach)
 local defs={}; for id,p in pairs(G.POWERS) do table.insert(defs,{id=id,max=p.max}) end
 s.pw=cleanLevels(raw.pw,defs); s.sensor=arr(raw.sensor,boolean); s.sensorOn=arr(raw.sensorOn,boolean)
 for i=1,8 do s.sensorOn[i]=s.sensorOn[i] and s.sensor[i] end
 s.sensorAcc=math.min(1,num(raw.sensorAcc)); s.tierSeen=rows(raw.tierSeen,int,0); s.xp=num(raw.xp); s.packs=int(raw.packs); s.pullsTotal=int(raw.pullsTotal); s.run=rows(raw.run,boolean,false)
 s.cards=cleanLevels(raw.cards,G.CARDS)
 for i=1,8 do for k=1,12 do founder(s,i,k) end end
 s.power=math.min(num(raw.power),G.powerCap(s)); s.clock=num(raw.clock); s.t=num(raw.t,G.now())
 s.buffs=cleanTimers(raw.buffs,{'surge','fork'}); s.cd=cleanTimers(raw.cd,{'surge','fork','overclock','drill'})
 s.abilitiesUsed=int(raw.abilitiesUsed); s.headApplied=boolean(raw.headApplied); s.history={}
 for _,v in ipairs(obj(raw.history)) do if type(v)=='string' and #s.history<50 then table.insert(s.history,string.sub(v,1,1000)) end end
 s.bt={}; for _,v in ipairs(obj(raw.bt)) do
  if type(v)=='table' and type(v.text)=='string' and contains({'space','unit','tab','energy','all'},v.kind) then
   local i,k=tonumber(v.i),tonumber(v.k)
   -- Persisted breakthrough indices use web zero-based values.
   if (v.kind~='unit' and v.kind~='tab') or (i and i%1==0 and i>=0 and i<8 and (v.kind~='unit' or (k and k%1==0 and k>=0 and k<12))) then
    table.insert(s.bt,{kind=v.kind,i=if i then i+1 else nil,k=if k then k+1 else nil,mult=num(v.mult,1),text=string.sub(v.text,1,1000),n=int(v.n)})
   end
  end
 end
 s.adEnd=math.min(num(raw.adEnd),s.clock+43200); s.droneEnd=math.min(num(raw.droneEnd),s.clock+600); s.droneMult=if raw.droneMult==2 or raw.droneMult==5 then raw.droneMult else 1
 s.lastAd=num(raw.lastAd); s.freeResearchAt=num(raw.freeResearchAt)
 if type(raw.bonus)=='table' then local b=raw.bonus; local function fm(v) return fix(v):max(1) end; s.bonus={unit=rows(b.unit,fm,1),tab=arr(b.tab,fm),all=fm(b.all),energy=fm(b.energy)} end
 G.unstick(s); return s
end
local skip={toasts=true,offline=true,pulls=true,noAch=true,allAuto=true,starved=true}
local function encode(v,depth)
 if Decimal.isDecimal(v) then return v:toString() end
 if type(v)~='table' then return v end
 local out={}; for k,x in pairs(v) do if not skip[k] then out[k]=encode(x,(depth or 0)+1) end end; return out
end
function G.serialize(s)
 local out=encode(s)
 if out.bt then for _,b in ipairs(out.bt) do if b.i then b.i-=1 end; if b.k then b.k-=1 end end end
 return out -- HttpService:JSONEncode at the server boundary; CLI needs no JSON dependency.
end
function G.migrate(old)
 local s=G.newState(); if type(old)~='table' then return s end
 s.ach=cleanAch(old.ach); s.tree=cleanLevels(old.tree,G.TREE); s.legacy=fix(old.legacy); s.legacyTotal=fix(old.legacyTotal or old.legacy):max(s.legacy); s.prestiges=int(old.prestiges); G.applyHeadStart(s); return s
end
return G
