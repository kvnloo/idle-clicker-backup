local G=require('../core')
local ok,P=pcall(require,'../src/Session')
local failed=0
local function test(name,fn) local good,e=pcall(fn); if good then print('PASS',name) else failed+=1;print('FAIL',name,e) end end
local function session() assert(ok);return P.new(1000) end
local function request(s,id,action,args) return P.dispatch(s,{id=id,action=action,args=args or {}},1000+id*.1) end
test('client cannot set balances, clocks, cards or ad rewards',function() local s=session();for i,a in ipairs({'setState','tick','load','addAdBoost','adPack','freeResearch','claimOfflineAd','droneReward'})do local r=request(s,i,a,{amount='1e500'});assert(not r.ok);end;assert(s.state.cur[1]:eq(10)) end)
test('malformed nested arguments never throw or mutate',function() local s=session();for i,args in ipairs({{},'junk',{i=1,k=0},{i=9,k=1},{i=1,k=1,want=0/0},{i=1,k=1,want=math.huge},{i={},k=1},{i=1,k=1,want=1,cur='1e900'}})do local r=request(s,i,'buy',args);assert(not r.ok) end;assert(s.state.cur[1]:eq(10)) end)
test('replayed request cannot spend twice',function() local s=session();assert(request(s,1,'buy',{i=1,k=1,want=1}).ok);local before=s.state.cur[1];assert(not request(s,1,'buy',{i=1,k=1,want=1}).ok);assert(s.state.cur[1]:eq(before)) end)
test('legitimate manual click works and runs once',function()local s=session();assert(request(s,1,'buy',{i=1,k=1,want=1}).ok);assert(request(s,2,'startCycle',{i=1,k=1}).ok);G.tick(s.state,10);assert(s.state.earned[1]:gte(1));local before=s.state.earned[1];G.tick(s.state,10);assert(s.state.earned[1]:eq(before))end)
test('free drone requires a live server-issued single-use offer',function()local s=session();assert(not request(s,1,'droneFree').ok);P.offerDrone(s,1001);assert(request(s,2,'droneCatch').ok);assert(request(s,3,'droneFree').ok);assert(not request(s,4,'droneFree').ok);assert(s.state.droneMult==2)end)
test('wrong-type saves and nested multipliers sanitize',function() local s=G.load({v=9,cur={'junk',{},'1e900'},units={'bad',{false}},bonus={unit={true},tab='bad'},bt={false,{},'bad'},buffs={surge='bad'},cards={c0_0='bad',evil=100},tree={head=999},cd={drill={}}});assert(s.cur[1]:gte(4));assert(s.cur[3]:eq('1e900'));assert(s.tree.head==1);assert(s.cards.evil==nil);G.tick(s,1) end)
assert(failed==0,tostring(failed)..' security failures')
