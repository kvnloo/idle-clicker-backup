local G=require('../core');local P=require('../src/Session')
local cases={false,42,'request',{}, {id=0,action='buy',args={}}, {id=1,action={},args={}}, {id=1,action='buy',args=false}, {id=1,action='buy',args={i=1,k=1,want=-1}}, {id=1,action='buy',args={i=1.5,k=1,want=1}}, {id=1,action='buy',args={i=1,k=1,want='Infinity'}}, {id=1,action='buy',args={i=1,k=1,want='1e900'}}, {id=1,action='buy',args={i=1,k=1,want=1},state={cur='1e900'}}, {id=1,action='reset',args={confirm=true}}, {id=1,action='preference',args={name='__proto__',value=true}}}
for i,m in ipairs(cases)do local session=P.new(1000);local ok,r=pcall(P.dispatch,session,m,1000);assert(ok and not r.ok,'malformed '..i);assert(session.state.cur[1]:eq(10))end
local session=P.new(1000)
for i=1,30 do assert(P.dispatch(session,{id=i,action='claimAllXP',args={}},1000).ok)end
assert(not P.dispatch(session,{id=31,action='claimAllXP',args={}},1000).ok)
assert(P.dispatch(session,{id=32,action='claimAllXP',args={}},1001).ok)
P.offerDrone(session,1000)
assert(not P.dispatch(session,{id=33,action='droneCatch',args={}},1016).ok)
P.offerDrone(session,1020)
assert(P.dispatch(session,{id=34,action='droneCatch',args={}},1021).ok)
assert(P.dispatch(session,{id=35,action='droneFree',args={}},1142).ok,'caught drone choice must not expire while the player decides')
assert(not P.dispatch(session,{id=36,action='droneFree',args={}},1143).ok,'caught offer remains single-use')
local raw=G.serialize(G.newState());raw.allAuto=true;raw.noAch=true;raw.cards={evil=999,c0_0=-1};raw.pw={micro=999,unknown=1};raw.tree={offline=999,unknown=2};raw.prog={{{}}};raw.bought={{math.huge}};raw.bonus={unit={false},tab={'bad',{}},energy='NaN',all=-10};raw.bt={42,{kind='unit',i=999,k=999,text='bad'}}
local clean=G.load(raw);assert(not clean.allAuto and not clean.noAch);assert(clean.cards.evil==nil);assert(clean.pw.micro==25 and clean.pw.unknown==nil);assert(clean.tree.offline==10 and clean.tree.unknown==nil);assert(#clean.bt==0);G.tick(clean,1)
print('PASS adversarial envelope/nested payloads, token bucket, drone expiry, privilege injection and corrupted save shapes')
