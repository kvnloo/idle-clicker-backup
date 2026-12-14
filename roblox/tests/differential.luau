local G=require('../core')
local fixtures=require('./fixtures')
G.now=function() return 1700000000000 end
local assertions,failed=0,0
local function normalize(v)
 if G.Decimal.isDecimal(v) then return v:toString() end
 if type(v)~='table' then return v end
 local t={}; for k,x in pairs(v) do if k~='t' and k~='toasts' and k~='noAch' and k~='allAuto' and k~='starved' then t[k]=normalize(x) end end
 if t.bt then for _,b in ipairs(t.bt) do if b.i then b.i-=1 end; if b.k then b.k-=1 end end end
 return t
end
local function compare(a,b,path)
 assertions+=1
 if type(b)=='table' then
  assert(type(a)=='table',path..' expected table, got '..tostring(a))
  for k,v in pairs(b) do compare(a[k],v,path..'.'..tostring(k)) end
 elseif type(b)=='string' and (tonumber(b) or string.match(b,'^[%+%-]?[%d%.]+e[%+%-]?%d+$')) then
  local da,db=G.D(a),G.D(b)
  local diff=da:sub(db):abs(); local scale=db:abs():max(1)
  assert(diff:div(scale):lt(2e-9),path..' got '..tostring(a)..' expected '..b)
 elseif type(b)=='number' then assert(type(a)=='number' and math.abs(a-b)<=2e-8*math.max(1,math.abs(b)),path..' got '..tostring(a)..' expected '..b)
 else assert(a==b,path..' got '..tostring(a)..' expected '..tostring(b)) end
end
local function query(s)
 local out={}
 for _,f in ipairs({'nextTab','totalPending','pullCost','readyPulls','poolSize','packCost','costMult','eupMult','energyParts','energyMult','prestigeGain','prestigeMult','startEnergy','powerCap','powerRate','energyCap','rawEnergyRate','energyRate','capped','achMult','luckyChance','luckyMult','dcMult','drillCost','drillSec','sensorCount','sensorCost','adBoostLeft','droneLeft','adMult','researchCost','eurekaMult'}) do out[f]=G[f](s) end
 if out.nextTab>0 then out.nextTab-=1 end
 out.tabs={}
 for i=1,8 do
  local t={unlocked=G.tabUnlocked(s,i),eupCost=G.eupCost(s,i),chainIn=G.chainIn(s,i),treeMult=G.treeMult(s,i),units={}}; out.tabs[i]=t
  for k=1,12 do table.insert(t.units,{cost=G.unitCost(s,i,k),cost10=G.costN(s,i,k,10),max=G.maxAfford(s,i,k),visible=G.unitVisible(s,i,k),unlocked=G.unitUnlocked(s,i,k),tier=G.tierLevel(s,i,k),progress=G.tierProgress(s,i,k),pending=G.pendingXP(s,i,k),cycle=G.cycleTime(s,i,k),auto=G.isAuto(s,i,k),running=G.isRunning(s,i,k),rate=G.ratePerSec(s,i,k),mult=G.unitMult(s,i,k)}) end
 end
 return normalize(out)
end
for _,case in ipairs(fixtures) do
 local ok,err=pcall(function()
  local s=G.load(case.initial); for k,v in pairs(case.flags) do s[k]=v end
  local seed=1234567
  local function rng() seed=(seed*16807)%2147483647; return (seed-1)/2147483646 end
  for n,step in ipairs(case.steps) do
   local a=table.clone(step.args); for i,v in ipairs(a) do if v=='MAX' then a[i]=math.huge end end
   local fn=step.fn
   if fn=='research' or fn=='openPulls' or fn=='openPack' or fn=='adPack' or fn=='pullCard' then a[1]=rng
   elseif fn=='freeResearch' then a[2]=rng elseif fn=='buyPower' then a[2]=rng end
   local result=G[fn](s,table.unpack(a)); result=normalize(result)
   if type(result)=='table' and result.kind then if result.i then result.i-=1 end; if result.k then result.k-=1 end end
   if step.result~=nil then compare(result,step.result,case.name..'.'..n..'.'..fn..'.result') end
   compare(normalize(s),step.state,case.name..'.'..n..'.'..fn..'.state')
  end
  compare(query(s),case.query,case.name..'.query')
 end)
 if ok then print('PASS',case.name) else failed+=1; print('FAIL',case.name,err) end
end
print(#fixtures..' cases, '..assertions..' assertions, '..failed..' failed')
assert(failed==0,'differential failures')
