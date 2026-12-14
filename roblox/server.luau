-- Native Roblox authority. Studio uses explicit session-only saves by default;
-- live places use DataStore with an atomic session lease. No HTTP or ad SDK.
local Players=game:GetService('Players')
local RunService=game:GetService('RunService')
local RS=game:GetService('ReplicatedStorage')
local DSS=game:GetService('DataStoreService')
local Http=game:GetService('HttpService')
local modules=RS:WaitForChild('DirtAI')
local authority=script.Parent:WaitForChild('DirtAuthority')
local G=require(authority.Core)
local Session=require(authority.Session)
local Persistence=require(authority.Persistence)
local remote=modules:WaitForChild('Action')
local update=modules:WaitForChild('Update')
local sessions={}
local loading={}
local store=if RunService:IsStudio() then nil else DSS:GetDataStore('DirtAI_v9_03')
local shuttingDown=false
Players.CharacterAutoLoads=false
local function wall() return DateTime.now().UnixTimestampMillis/1000 end
G.now=function() return DateTime.now().UnixTimestampMillis end
local function wireResult(v)
 if G.Decimal.isDecimal(v) then return v:toString() end
 if type(v)~='table' then return v end
 local r={};for k,x in pairs(v) do r[k]=wireResult(x) end;return r
end
local function send(player,s,reply)
 if player.Parent~=Players then return end
 local packet=Session.snapshot(s,wall());packet.reply=wireResult(reply)
 update:FireClient(player,packet)
end
local function save(player,s,release)
 if not store then s.saveStatus='Studio: session only';return true end
 if s.saving then return false end
 if s.readOnly then return false end
 s.saving=true;s.state.t=G.now()
 local snapshot=G.load(G.serialize(s.state))
 local saved,why
 local ok,err=pcall(function()
  saved=store:UpdateAsync('player_'..player.UserId,function(old)
   local v,e=Persistence.save(old,s.owner,wall(),snapshot,s.prefs,release);why=e;return v
  end)
 end)
 s.saving=false
 if ok and saved and saved.owner==(if release then nil else s.owner) and not why then s.saveStatus='Saved';s.lastSave=wall();return true end
 s.saveStatus='Save failed; retrying'
 if why=='lost-lock' then s.readOnly=true;s.saveStatus='Save session changed; reconnect to protect progress' end
 warn('DirtAI save failed for',player.UserId,why or tostring(err))
 return false
end
local function join(player)
 if loading[player] or sessions[player] then return end
 loading[player]=true
 local gui=player:WaitForChild('PlayerGui')
 if not gui:FindFirstChild('DirtAI') then game:GetService('StarterGui').DirtAI:Clone().Parent=gui end
 local s=Session.new(wall());s.owner=Http:GenerateGUID(false);s.saveStatus='Studio: session only'
 if store then
  local acquired=nil
  for attempt=1,3 do
   local why
   local ok,result=pcall(function()return store:UpdateAsync('player_'..player.UserId,function(old)local value,e=Persistence.acquire(old,s.owner,wall());why=e;return value end)end)
   if ok and result and result.owner==s.owner and not why then acquired=result;break end
   if player.Parent~=Players then loading[player]=nil;return end
   update:FireClient(player,{fatal='Your save is unavailable. Retrying without overwriting it.'})
   task.wait(attempt*3)
  end
  if not acquired then loading[player]=nil;player:Kick('Your save could not be loaded safely. Please reconnect.');return end
  s.state=G.load(acquired.state);s.prefs=Persistence.preferences(acquired.prefs);s.saveStatus='Saved'
  G.catchUp(s.state,G.now())
 end
 s.lastSave=wall();s.lastTick=wall();s.sendAcc=0;s.tickAcc=0
 sessions[player]=s;loading[player]=nil
 send(player,s)
end
remote.OnServerEvent:Connect(function(player,message)
 local s=sessions[player];if not s or s.readOnly or shuttingDown then return end
 -- The handshake is read-only and rate limited separately by the same token bucket.
 if type(message)=='table' and message.action=='hello' then
  local now=wall();if (s.lastHello or 0)+1>now then return end;s.lastHello=now;send(player,s);return
 end
 local ok,reply=pcall(Session.dispatch,s,message,wall())
 if not ok then warn('DirtAI action failed:',reply);reply={ok=false,error='Action could not complete'} end
 if type(message)=='table' then
  if type(message.id)=='number' and message.id==message.id and message.id>=1 and message.id<=9007199254740991 then reply.id=message.id end
  if type(message.action)=='string' and #message.action<=32 then reply.action=message.action end
 end
 if not reply.ok then
  -- Invalid/spammed requests must not amplify into a full state stream.
  local now=wall();if now>(s.lastReject or 0)+1 then s.lastReject=now;update:FireClient(player,{rejected=true,reply=reply})end
  return
 end
 send(player,s,reply)
end)
RunService.Heartbeat:Connect(function(dt)
 if shuttingDown then return end
 for player,s in pairs(sessions) do
  if s.readOnly then continue end
  s.tickAcc+=dt;s.sendAcc+=dt
  if s.tickAcc>=.1 then
   local elapsed=s.tickAcc;s.tickAcc=0
   local ok,err=pcall(G.tick,s.state,elapsed)
   if not ok then s.readOnly=true;s.saveStatus='Simulation paused to protect your save';warn(err) end
   s.revision+=1
  end
  local now=wall()
  if s.droneAt<=now and s.droneUntil<=now and s.droneClaimUntil<=now then
   if s.uiModal or s.uiFocused==false then s.droneAt=now+180+math.random()*120
   else Session.offerDrone(s,now);s.droneAt=now+195+math.random()*120 end
  end
  if s.sendAcc>=.1 then s.sendAcc=0;send(player,s) end
  if now-s.lastSave>=45 and not s.saving then s.lastSave=now;task.spawn(save,player,s,false) end
 end
end)
Players.PlayerAdded:Connect(join)
Players.PlayerRemoving:Connect(function(player)
 local s=sessions[player];if not s then return end
 local deadline=wall()+12;while s.saving and wall()<deadline do task.wait(.1) end
 for attempt=1,3 do if save(player,s,true) then break end;task.wait(attempt) end
 sessions[player]=nil
end)
for _,player in ipairs(Players:GetPlayers()) do task.spawn(join,player) end
game:BindToClose(function()
 shuttingDown=true;local remaining=0
 for player,s in pairs(sessions) do remaining+=1;task.spawn(function()
  local deadline=wall()+10;while s.saving and wall()<deadline do task.wait(.1) end
  for attempt=1,3 do if save(player,s,true) then break end;task.wait(attempt) end
  remaining-=1
 end)end
 local deadline=wall()+25;while remaining>0 and wall()<deadline do task.wait(.1) end
end)
-- Local Studio command-bar harness, never present on a live server. No Remote
-- accepts save import or fixture state. See STUDIO_TEST.md for commands.
if RunService:IsStudio() then
 local harness=Instance.new('BindableFunction');harness.Name='StudioHarness';harness.Parent=script
 harness.OnInvoke=function(command,userId,raw)
  local p=Players:GetPlayerByUserId(userId);local s=p and sessions[p];if not s then return nil end
  if command=='export' then s.state.t=G.now();return Http:JSONEncode({state=G.serialize(s.state),prefs=s.prefs}) end
  if command=='import' then
   local decoded=Http:JSONDecode(raw);s.state=G.load(decoded.state or decoded);s.prefs=Persistence.preferences(decoded.prefs);G.catchUp(s.state,G.now());s.revision+=1;send(p,s);return true
  end
  if command=='fixture' then
   s.state=G.newState();local state=s.state;state.cur=table.create(8,G.D('1e100'));state.tabSeen=table.create(8,true);state.legacy=G.D(1000);state.legacyTotal=G.D(1000)
   for i=1,8 do for k=1,12 do state.units[i][k]=G.D(math.floor(260/k));state.seen[i][k]=true;state.cards[G.cardId(i,k)]=({1,3,6,10,15,28,55,66})[(k-1)%8+1] end end
   state.earned[7]=G.D('1e6');s.prefs.tutorial.__skip=true;s.revision+=1;send(p,s);return true
  end
  if command=='drone' then Session.offerDrone(s,wall());send(p,s);return true end
  if command=='snapshot' then return Session.snapshot(s,wall()) end
  return nil
 end
end
