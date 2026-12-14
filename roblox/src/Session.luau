-- Pure server request boundary; no client authority over time, RNG or balances.
local G=require(if script then script.Parent.Core else '../core')
local P={}
local function integer(x,min,max) return type(x)=='number' and x==x and x%1==0 and x>=min and x<=max end
local function fields(t,allowed) if type(t)~='table' then return false end;for k in pairs(t) do if type(k)~='string' or not allowed[k] then return false end end;return true end
local function unit(a) return integer(a.i,1,8) and integer(a.k,1,12) end
local function tab(a) return integer(a.i,1,8) end
function P.new(now,state)
 return {state=state or G.newState(),lastId=0,tokens=30,tokenAt=now,revision=0,prefs={mode='1',tutorial={},panels={}},droneAt=now+180+math.random()*120,droneUntil=0,droneClaimUntil=0}
end
function P.offerDrone(session,now) session.droneUntil=now+15;session.droneClaimUntil=0 end
local handlers={
 buy={keys={i=true,k=true,want=true},check=function(a) return unit(a) and (a.want=='max' or integer(a.want,1,1e12)) end,run=function(s,a) return G.buy(s,a.i,a.k,if a.want=='max' then math.huge else a.want) end},
 startCycle={keys={i=true,k=true},check=unit,run=function(s,a) return G.canBuy(s,a.i,a.k) and G.startCycle(s,a.i,a.k) end},
 claimXP={keys={i=true,k=true},check=unit,run=function(s,a) return G.claimXP(s,a.i,a.k) end},
 claimAllXP={keys={},run=G.claimAllXP}, openPulls={keys={},run=G.openPulls},
 unlockTab={keys={i=true},check=tab,run=function(s,a)return G.unlockTab(s,a.i)end},
 buyEup={keys={i=true},check=tab,run=function(s,a)return G.buyEup(s,a.i)end},
 buyPower={keys={name=true},check=function(a)return type(a.name)=='string' and G.POWERS[a.name]~=nil end,run=function(s,a)return G.buyPower(s,a.name)end},
 buySensor={keys={i=true},check=tab,run=function(s,a)return G.buySensor(s,a.i)end},
 toggleSensor={keys={i=true},check=tab,run=function(s,a)return G.toggleSensor(s,a.i)end},
 useDrill={keys={i=true},check=tab,run=function(s,a)return G.useDrill(s,a.i)end},
 research={keys={},run=G.research},
 useAbility={keys={name=true},check=function(a)return a.name=='overclock' or a.name=='fork' or a.name=='surge' end,run=function(s,a)return G.tabUnlocked(s,G.COMP) and G.useAbility(s,a.name)end},
 buyTree={keys={name=true},check=function(a)if type(a.name)~='string' then return false end;for _,t in ipairs(G.TREE) do if t.id==a.name then return true end end;return false end,run=function(s,a)return G.buyTree(s,a.name)end},
 buyAllTree={keys={},run=G.buyAllTree}, prestige={keys={},run=G.prestige},
 collectOffline={keys={},run=function(s)return G.claimOffline(s,false)end},
}
local tutorialIds={buy=true,tap=true,tier=true,pull=true,cards=true,tab=true,chain=true,eup=true,ceiling=true,prestige=true,__skip=true}
local panelIds={msbox=true,logbox=true,legacybox=true,graphics=true,stats=true,reset=true,collection=true,index=true,recent=true,breakthroughs=true}
function P.dispatch(session,message,now)
 local function reject(reason) return {ok=false,error=reason} end
 if not fields(message,{id=true,action=true,args=true}) or not integer(message.id,1,9007199254740991) or type(message.action)~='string' or #message.action>32 then return reject('Invalid request') end
 if message.id<=session.lastId then return reject('Request already handled') end
 session.lastId=message.id
 session.tokens=math.min(30,session.tokens+math.max(0,now-session.tokenAt)*12);session.tokenAt=now
 if session.tokens<1 then return reject('Please slow down') end;session.tokens-=1
 local action,a=message.action,message.args
 if type(a)~='table' then return reject('Invalid arguments') end
 if action=='presence' then
  if not fields(a,{modal=true,focused=true}) or type(a.modal)~='boolean' or type(a.focused)~='boolean' then return reject('Invalid presence')end
  session.uiModal=a.modal;session.uiFocused=a.focused;return {ok=true,result=true}
 end
 if action=='droneCatch' or action=='droneFree' or action=='droneDismiss' then
  if not fields(a,{}) then return reject('Invalid arguments') end
  if action=='droneCatch' then
   if session.droneUntil<=now then return reject('Drone expired') end
   session.droneUntil=0;session.droneClaimUntil=math.huge -- caught choice stays open until chosen/dismissed, as in main.js
  elseif action=='droneFree' then
   if session.droneClaimUntil<=now then return reject('Drone expired') end
   session.droneClaimUntil=0;G.droneReward(session.state,'free');session.droneAt=now+180+math.random()*120
  else session.droneClaimUntil=0;session.droneUntil=0;session.droneAt=now+180+math.random()*120 end
  session.revision+=1;return {ok=true,result=true}
 end
 if action=='preference' then
  if not fields(a,{name=true,value=true}) then return reject('Invalid preference') end
  if a.name=='mode' and (a.value=='1' or a.value=='10' or a.value=='100' or a.value=='max') then session.prefs.mode=a.value
  elseif a.name=='fxLow' and type(a.value)=='boolean' then session.prefs.fxLow=a.value
  elseif tutorialIds[a.name] and a.value==true then session.prefs.tutorial[a.name]=true
  elseif panelIds[a.name] and type(a.value)=='boolean' then session.prefs.panels[a.name]=a.value
  else return reject('Invalid preference') end
  return {ok=true,result=true}
 end
 if action=='reset' then
  if not fields(a,{confirm=true}) or a.confirm~='WIPE' then return reject('Confirmation required') end
  session.state=G.newState();session.prefs.tutorial={};session.droneUntil=0;session.droneClaimUntil=0;session.revision+=1
  return {ok=true,result=true}
 end
 local h=handlers[action]
 if not h or not fields(a,h.keys) or (h.check and not h.check(a)) then return reject('Invalid action') end
 -- Never pass client data as a random function or simulated time argument.
 local result
 if action=='research' then result=G.research(session.state)
 elseif action=='openPulls' then result=G.openPulls(session.state)
 else result=h.run(session.state,a) end
 session.revision+=1
 return {ok=true,result=result}
end
function P.snapshot(session,now)
 local s=session.state
 local packet={v=1,revision=session.revision,state=G.serialize(s),prefs=session.prefs,droneLeft=math.max(0,session.droneUntil-now),saveStatus=session.saveStatus or 'session'}
 if s.offline then packet.offline={sec=s.offline.sec,gain=s.offline.gain:toString()} end
 packet.pulls=s.pulls or {};packet.toasts=s.toasts or {};packet.starved={};for i=1,8 do packet.starved[i]=not not (s.starved or {})[i] end
 -- Don't clear toasts here: client acknowledges by monotonically increasing list position.
 return packet
end
return P
