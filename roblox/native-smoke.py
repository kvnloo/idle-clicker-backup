from pathlib import Path
prefix='''-- Generated test wrapper around the actual LocalScript; no code translation.
local G=require('../core');local Session=require('../src/Session');local V=require('../src/Presentation');local Mock=require('./roblox-mock')
G.now=function()return 1700000000000 end
local GlyphLayout=require('../src/GlyphLayout')
local LayoutFixtures=require('./layout-fixtures')
local Layout05Fixtures=require('./layout09-fixtures')
local Footer05Fixtures=require('./footer09-fixtures')
local ctx=Mock.setup(G,Session,V)
local gs=ctx.game:GetService("GuiService")
function gs:GetPropertyChangedSignal() return {Connect=function() end} end
function gs:GetGuiInset() return Mock.Vector2.new(12,58),Mock.Vector2.new(14,8) end
local game,script,task,require=ctx.game,ctx.script,ctx.task,ctx.require
local Font=Mock.Font
local Instance,Enum,UDim,UDim2,Vector2,Color3=Mock.Instance,Mock.Enum,Mock.UDim,Mock.UDim2,Mock.Vector2,Mock.Color3
local NumberSequence,NumberSequenceKeypoint,ColorSequence,TweenInfo=Mock.NumberSequence,Mock.NumberSequenceKeypoint,Mock.ColorSequence,Mock.TweenInfo
do
'''
suffix='''
end
local function find(name)local o=ctx.gui:FindFirstChild(name,true);assert(o,'missing native control '..name);return o end
local function click(name)find(name).Activated:Fire()end
assert(ctx.gui:GetAttribute('Ready')==true)
local safeRoot=find('Root')
assert(safeRoot.Position.Y.Offset==58,'Roblox controls cover the header')
assert(safeRoot.Position.X.Offset==12,'left device inset')
assert(safeRoot.Size.Y.Offset==-66 and safeRoot.Size.X.Offset==-26,'bottom and right insets')
click('b0_0');assert(ctx.session.state.units[1][1]:gte(1));assert(ctx.session.state.earned[1]:eq(0))
click('cy0_0');G.tick(ctx.session.state,1);ctx.session.revision+=1;ctx.send();assert(ctx.session.state.earned[1]:gt(.99))
click('trophy');assert(find('achmodal'));click('Close')
click('menu');assert(find('setmodal'));click('graphics_summary');click('fxbtn');assert(ctx.session.prefs.fxLow);click('Close')
local s=ctx.session.state;s.cur=table.create(8,G.D('1e100'));s.tabSeen=table.create(8,true);s.legacy=G.D(1000);s.legacyTotal=G.D(1000);s.earned[7]=G.D('1e6')
for i=1,8 do for k=1,12 do s.units[i][k]=G.D(260);s.seen[i][k]=true;s.cards[G.cardId(i,k)]=10 end end
ctx.session.prefs.tutorial.__skip=true;ctx.session.revision+=1;ctx.send()
for i=0,7 do click('tab'..i);assert(find('pane'..i));assert(find('b'..i..'_11'))end
click('tab1');click('eup1');assert(s.eup[2]==1);click('pw_brick');assert(s.pw.brick==1)
click('tab3');click('sn0');assert(s.sensor[1]);click('sn0');assert(not s.sensorOn[1])
click('tab6');click('research');assert(s.research==1);assert(not ctx.gui:FindFirstChild('dialog',true))
click('cardsbtn');assert(find('cardmodal'));assert(find('Index_c7_11'));click('Close')
s.xp=50;ctx.session.revision+=1;ctx.send();click('cardsbtn');assert(find('reveal'));click('Collect')
click('menu');click('legacybox_summary');click('tr_head');assert(s.tree.head==1);click('Close')
Session.offerDrone(ctx.session,1000);ctx.send();ctx.services.RunService.RenderStepped:Fire(.1);click('drone');assert(find('dialog'));click('Claim x2 production for 1 min');assert(s.droneMult==2)
click('menu');click('prestige');assert(find('dialog'));click('Cancel')
click('menu');click('reset_summary');click('resetButton');click('Cancel');assert(ctx.session.state.cards.c0_0)
local root=find('Root');root.AbsoluteSize=Vector2.new(390,844);root:GetPropertyChangedSignal('AbsoluteSize'):Fire();ctx.services.RunService.RenderStepped:Fire(.1)
print('PASS actual LocalScript mocked native hierarchy, manual cycle, eight tabs, modals, upgrades, sensors, research, pulls, tree, drone, confirmations and mobile layout execution')
'''
Path('tests/run09-native-generated.luau').write_text(prefix+Path('ui.luau').read_text()+suffix)
