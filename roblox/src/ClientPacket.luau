-- One validation point for all display-only fields received from the server.
-- Economy/save validation remains Core.load's responsibility.
local G=require(if script then script.Parent.Core else '../core')
local P={}
local function integer(v,min,max)return type(v)=='number' and v==v and v%1==0 and v>=min and v<=max end
local function finite(v,min,max)return type(v)=='number' and v==v and v>=min and v<=max end
local function stringValue(v,max)return type(v)=='string' and #v<=max end
local function pulls(raw)
 if type(raw)~='table' then return {} end
 local result={}
 for _,v in ipairs(raw)do
  if type(v)=='table' and type(v.id)=='string' and G.CARD[v.id] and integer(v.level,0,20) and (v.up==nil or type(v.up)=='boolean') then
   table.insert(result,{id=v.id,level=v.level,up=v.up==true})
  end
 end
 return result
end
function P.preferences(raw)
 local p={mode='1',tutorial={},panels={}}
 if type(raw)~='table' then return p end
 if table.find({'1','10','100','max'},raw.mode) then p.mode=raw.mode end
 if type(raw.fxLow)=='boolean' then p.fxLow=raw.fxLow end
 for _,k in ipairs({'tutorial','panels'})do if type(raw[k])=='table' then for id,v in pairs(raw[k])do if stringValue(id,32) and type(v)=='boolean' then p[k][id]=v end end end end
 return p
end
local function reply(raw)
 if type(raw)~='table' or not integer(raw.id,1,9007199254740991) or type(raw.ok)~='boolean' then return nil end
 local r={id=raw.id,action=if stringValue(raw.action,32)then raw.action else nil,ok=raw.ok,error=if stringValue(raw.error,256) then raw.error else 'Please try again'}
 if not raw.ok then return r end
 if raw.action=='openPulls' or raw.action=='unlockTab' then r.result=if raw.result==false then false else pulls(raw.result)
 elseif raw.action=='research' then
  local b=raw.result
  if type(b)=='table' and stringValue(b.name,256) and stringValue(b.desc,2048) then r.result={name=b.name,desc=b.desc} end
 elseif type(raw.result)=='boolean' or finite(raw.result,0,1e300) or stringValue(raw.result,128) then r.result=raw.result end
 return r
end
function P.read(raw,revision)
 if type(raw)~='table' then return nil end
 if raw.rejected==true then local r=reply(raw.reply);return if r and not r.ok then {rejected=true,reply=r} else nil end
 if stringValue(raw.fatal,1024) then return {fatal=raw.fatal} end
 if raw.v~=1 or not integer(raw.revision,0,9007199254740991) or raw.revision<revision or type(raw.state)~='table' then return nil end
 local p={v=1,revision=raw.revision,state=raw.state,prefs=P.preferences(raw.prefs),pulls=pulls(raw.pulls),starved={},toasts={},reply=reply(raw.reply),droneLeft=if finite(raw.droneLeft,0,15) then raw.droneLeft else 0,saveStatus=if stringValue(raw.saveStatus,256)then raw.saveStatus else ''}
 for i=1,8 do p.starved[i]=type(raw.starved)=='table' and raw.starved[i]==true end
 if type(raw.toasts)=='table' then for _,id in ipairs(raw.toasts)do if stringValue(id,64) then table.insert(p.toasts,id) end end end
 if type(raw.offline)=='table' and finite(raw.offline.sec,0,604800) and (finite(raw.offline.gain,0,1e300) or stringValue(raw.offline.gain,128)) then p.offline={sec=raw.offline.sec,gain=G.D(raw.offline.gain):max(0)} end
 return p
end
return P
