local G=require('../core')
local s=G.newState()
assert(not G.prestige(s) and G.cycleTime(s,1,12)==1200)
s.earned[7]=G.D(1e8)
s.tabSeen=table.create(8,true)
s.bought[1][1]=9
s.bought[1][12]=1
s.sensor[1],s.sensor[2],s.sensorOn[1]=true,true,true
assert(G.prestige(s))
assert(s.units[1][1]:eq(1) and s.units[1][12]:eq(1))
assert(s.bought[1][1]==0 and s.xp==0 and not next(s.cards))
assert(G.canBuy(s,1,12) and not G.unitUnlocked(s,1,3))
assert(G.nextTab(s)==-1 and G.isAuto(s,1,12) and not G.isAuto(s,1,2))
local seconds=G.cycleTime(s,1,12)
assert(seconds<=30)
G.tick(s,seconds/2)
assert(s.units[1][11]:eq(0))
s=G.load(G.serialize(s))
G.tick(s,seconds/2)
assert(s.units[1][11]:gt(0) and s.earned[1]:gt(0))
assert(s.sensorOn[1] and s.sensor[2] and not s.sensorOn[2])
s.earned[7]=G.D(1e8)
assert(G.prestige(s) and G.cycleTime(s,1,12)<seconds and s.units[1][12]:eq(1))
for _=1,6 do
 s.earned[7]=G.D(1e8)
 assert(G.prestige(s))
 assert(G.cycleTime(s,1,1)==.5)
end
assert(G.cycleTime(s,1,12)==18.75/16)
local old=G.serialize(s)
old.mastered=nil
assert(G.cycleTime(G.load(old),1,12)==1200)
print('PASS Singularity rebuild and persistence')
