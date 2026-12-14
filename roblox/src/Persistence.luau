-- DataStore-independent lease callbacks, exercised by CLI tests.
local G=require(if script then script.Parent.Core else '../core')
local P={LEASE=120,SCHEMA=1}
function P.acquire(old,owner,now)
 if old~=nil and type(old)~='table' then return nil,'corrupt' end
 if old and old.schema~=1 and old.v~=9 then return nil,'version' end
 if old and old.schema==1 then
  if type(old.state)~='table' or old.state.v~=9 then return nil,'corrupt' end
  if old.owner~=nil and old.owner~=owner and type(old.leaseUntil)=='number' and old.leaseUntil>now then return nil,'locked' end
 end
 local state=if old then (if old.schema==1 then old.state else old) else G.serialize(G.newState())
 return {schema=1,state=state,prefs=if old and type(old.prefs)=='table' then old.prefs else {},owner=owner,leaseUntil=now+P.LEASE,revision=if old and type(old.revision)=='number' and old.revision==old.revision and old.revision>=0 and old.revision<math.huge then math.floor(old.revision)else 0}
end
function P.save(old,owner,now,state,prefs,release)
 if type(old)~='table' or old.schema~=1 or old.owner~=owner then return nil,'lost-lock' end
 return {schema=1,state=G.serialize(state),prefs=prefs,owner=if release then nil else owner,leaseUntil=if release then 0 else now+P.LEASE,revision=(old.revision or 0)+1}
end
function P.preferences(raw)
 local p={mode='1',tutorial={},panels={}} 
 if type(raw)~='table' then return p end
 if table.find({'1','10','100','max'},raw.mode) then p.mode=raw.mode end
 if type(raw.fxLow)=='boolean' then p.fxLow=raw.fxLow end
 for _,key in ipairs({'tutorial','panels'}) do if type(raw[key])=='table' then for name,value in pairs(raw[key]) do if type(name)=='string' and #name<32 and type(value)=='boolean' then p[key][name]=value end end end end
 return p
end
return P
