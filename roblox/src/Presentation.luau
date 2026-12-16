-- The textual projection of main.js, kept pure for CLI/browser differential checks.
local G=require(if script then script.Parent.Core else '../core')
local V={}
V.themes={{'ff9a2e','ffd88a','7a3208'},{'c98d4f','efcf9c','5a3818'},{'d9693c','f6ae8a','5c2814'},{'56d6dc','d2fcff','1b6066'},{'38d97f','bfffd8','0d5430'},{'4ca6ff','c9e5ff','123c70'},{'b46dff','ead2ff','4a1c88'},{'86b2ff','eef3ff','27336e'}}
V.chapters={{'The First Fire','From a single spark to a world on the grid.'},{'The Living Ground','Shape the terrain and uncover what lies beneath.'},{'The Age of Metal','Turn raw seams into the materials of industry.'},{'The Crystal Age','Refine the earth into the substrate of electronics.'},{'The Circuit Age','Etch more capability into less material.'},{'The Machine Room','Bring racks of computation online.'},{'The Learning Age','Make computation learn, reason, and discover.'},{'Beyond Earth','Build on a scale no single planet can contain.'}}
local SUF={'','K','M','B','T','Qa','Qi','Sx','Sp','Oc','No','Dc','UDc','DDc','TDc','QaDc','QiDc','SxDc','SpDc','OcDc','NoDc','Vg'}
local U={'','U','D','T','Qa','Qi','Sx','Sp','Oc','No'};local T={'','Dc','Vg','Tg','Qag','Qig','Sxg','Spg','Ocg','Ng'}
for m=21,99 do table.insert(SUF,U[m%10+1]..T[math.floor(m/10)+1]) end
function V.fmt(x)
 if type(x)=='number' and (x==math.huge or x==-math.huge or x~=x) then return '∞' end
 local n=G.D(x);local neg=if n:lt(0) then '-' else '';local a=n:abs()
 if a:lt(1000) then return neg..string.format('%.0f',math.floor(a:toNumber()+1e-9)) end
 if a.exponent<303 then local i=math.floor(a.exponent/3);return neg..string.format('%.2f',a.mantissa*10^(a.exponent-3*i))..' '..SUF[i+1] end
 local m=tonumber(string.format('%.2f',a.mantissa));local e=a.exponent;if m>=10 then m/=10;e+=1 end
 return neg..string.format('%.2f',m)..'e'..string.format('%.0f',e)
end
function V.clock(t)
 if t>359999 then return '>99h' end
 return (if math.floor(t/3600)>0 then math.floor(t/3600)..':' else '')..string.format('%02d:%02d',math.floor(t/60)%60,math.floor(t%60))
end
function V.secs(t) return if t>=60 then V.clock(t) else string.format(if t<10 then '%.2fs' else '%.1fs',t) end
function V.tabName(i) return if i==8 then 'Space' else G.TABS[i].cur end
function V.reqText(s,r)
 if not G.reqKnown(s,r) then return '🔒 Locked' end
 if r.tab then return '🔒 Needs the '..V.tabName(r.tab)..' tab' end
 return '🔒 Needs '..V.fmt(r.n)..' '..G.TABS[r.i].units[r.k]..' ('..V.fmt(s.units[r.i][r.k]:min(r.n):floor())..'/'..V.fmt(r.n)..')'
end
function V.row(s,i,k,mode)
 local visible=G.unitVisible(s,i,k);local open=G.unitUnlocked(s,i,k);local units=s.units[i][k];local mult=G.unitMult(s,i,k);local cyc=G.cycleTime(s,i,k)
 local cl,tl,px=G.cardLevel(s,G.cardId(i,k)),G.tierLevel(s,i,k),G.pendingXP(s,i,k)
 local what=if k==1 then (if i==1 then '⚡' else G.TABS[i].cur) else G.TABS[i].units[k-1]
 local has=units:gt(0);local idle=has and not G.isRunning(s,i,k);local per=units:mul(mult);local progress=s.prog[i][k] or 0
 local speed=G.speedLevel(s,i,k)
 local detail=if not open then V.reqText(s,G.unitReq(i,k)) else (if cl>0 or s.mastered[i][k] then (if cl>0 then '🃏 Lv'..cl..' ' else '')..'auto'..(if speed>0 then ' · ⏩ x'..V.fmt(G.D(2):pow(speed)) else '')..' · ' else '')..'Tier '..tl..(if px>0 then ' · ⭐ tap orb: +'..px..' XP' else '')..' · next at '..V.fmt(G.nextMilestone(s,i,k))
 if open and cl==0 and not s.mastered[i][k] then
  detail=V.fmt(units:floor())..'/10 owned · Unlock '..G.CARD[G.cardId(i,k)].who
 end
 local cycleText
 if not has then cycleText=V.secs(cyc)..' cycle'
 elseif idle then cycleText='▶ Tap to run: +'..V.fmt(per)..' '..what..' in '..V.secs(cyc)..' (get the card to automate)'
 elseif cyc<.5 then cycleText='+'..V.fmt(G.ratePerSec(s,i,k,mult))..' '..what..'/s'
 else cycleText='+'..V.fmt(per)..' '..what..' in '..V.secs(cyc*(1-progress)) end
 local want=if mode=='max' then G.maxAfford(s,i,k) else tonumber(mode) or 1
 local cost=if want>0 then G.costN(s,i,k,want) else G.unitCost(s,i,k)
 local afford=s.cur[1]:gte(cost);local label
 if not open then label='Locked'
 elseif mode=='max' and want>0 then label='Buy max ('..V.fmt(want)..'): '..V.fmt(cost)..' ⚡'
 else label=(if afford then '' else "Can't buy: ")..(if mode=='max' then 'Buy 1: ' else 'Buy x'..want..': ')..V.fmt(cost)..' ⚡' end
 return {visible=visible,open=open,name=(if open then '' else '🔒 ')..G.TABS[i].units[k],count=V.fmt(units:floor()),detail=detail,cycleText=cycleText,progress=if not has or idle then 0 elseif cyc<.5 then 1 else progress,ring=if px>0 then 1 else G.tierProgress(s,i,k),pending=px,manual=has and not G.isAuto(s,i,k),idle=idle,buy=label,afford=open and afford,buyProgress=if cost:gt(0) then math.min(1,s.cur[1]:div(cost):toNumber()) else 1,mult=if mult:gt(1) then 'x'..V.fmt(mult) else '',cycle=cyc,per=V.fmt(per),tier=tl}
end
return V
