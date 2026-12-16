-- Native ScreenGui port of frozen main.js. All mutations are requests to Server;
-- local interpolation changes only progress pixels, never economy or rewards.
local Players=game:GetService('Players')
local RS=game:GetService('ReplicatedStorage')
local RunService=game:GetService('RunService')
local TweenService=game:GetService('TweenService')
local UserInputService=game:GetService('UserInputService')
local GuiService=game:GetService('GuiService')
local TextService=game:GetService('TextService')
local modules=RS:WaitForChild('DirtAI')
local G=require(modules.Core)
local V=require(modules.Presentation)
local Packet=require(modules.ClientPacket)
local Art=require(modules.Art)
local FontMetrics=require(modules.FontMetrics)
local GlyphText=require(modules.GlyphText)
local action=modules:WaitForChild('Action');local update=modules:WaitForChild('Update')
local gui=script.Parent
-- The game owns the complete viewport. 03 left the default top inset as sky.
gui.IgnoreGuiInset=true
gui.ScreenInsets=Enum.ScreenInsets.None
local fmt,clock,secs=V.fmt,V.clock,V.secs
local modal=nil;local modalDismiss=nil;local windowFocused=true;local previousSelection=nil
local colors={bg='101316',panel='171b20',header='0f1117',text='ece8df',muted='aab0bd',gold='ffcf4a'}
local function color(h) return Color3.fromHex(h) end
local function node(class,parent,name,props)
 local o=Instance.new(class);o.Name=name
 for k,v in pairs(props or {}) do o[k]=v end
 o.Parent=parent;return o
end
local function corner(o,r) return node('UICorner',o,'Corner',{CornerRadius=UDim.new(0,r or 10)}) end
local function stroke(o,h,width) return node('UIStroke',o,'Edge',{Color=color(h),Thickness=width or 1,ApplyStrokeMode=Enum.ApplyStrokeMode.Border,BorderStrokePosition=Enum.BorderStrokePosition.Inner}) end
local function frame(parent,name,h,bg)
 return node('Frame',parent,name,{Size=UDim2.new(1,0,0,h or 0),BorderSizePixel=0,BackgroundColor3=color(bg or colors.panel)})
end
local fonts=setmetatable({},{__mode='k'})
local fontScales={}
local typographyChanged=nil
local function cssSize(o)return o:GetAttribute('CssTextSize') or o.TextSize end
local function nativeSize(o,size)return size*(o:GetAttribute('FontMetricScale') or 1)end
local function textSize(o,size)
 o:SetAttribute('CssTextSize',size);o.TextSize=nativeSize(o,size)
 local leading=o:GetAttribute('CssLineHeight');if leading then o.LineHeight=math.clamp(size*leading/o.TextSize,1,3)end
end
local function font(o,f,weight)
 weight=weight or Enum.FontWeight.Medium
 local face=Font.fromEnum(f);face.Weight=weight;o.FontFace=face;fonts[o]=f
 local key=tostring(f):match('[^.]+$')..'_'..tostring(weight):match('[^.]+$')
 local entry=fontScales[key]
 if not entry then
  entry={scale=1,controls=setmetatable({},{__mode='k'})};fontScales[key]=entry
  local target=FontMetrics.widths[key]
  if target then task.defer(function()
   local params=Instance.new('GetTextBoundsParams');params.Text=FontMetrics.sample;params.Font=face;params.Size=100;params.Width=100000
   local ok,bounds=pcall(function()return TextService:GetTextBoundsAsync(params)end);params:Destroy()
   if not ok or bounds.X<=0 then warn('DirtAI font metrics unavailable:',key);return end
   -- Match the original font's representative advance width, not screenshot pixels.
   -- Bound unexpected fallback metrics; individual letter shapes still differ.
   entry.scale=math.clamp(target/bounds.X,.75,1.8)
   for control in pairs(entry.controls)do if control.Parent and control:GetAttribute('FontMetricKey')==key then
    control:SetAttribute('FontMetricScale',entry.scale);textSize(control,cssSize(control))
   end end
   if typographyChanged then typographyChanged()end
  end)end
 end
 entry.controls[o]=true;o:SetAttribute('FontMetricKey',key);o:SetAttribute('FontMetricScale',entry.scale)
 textSize(o,cssSize(o));GlyphText.attach(o,key)
end
local function text(parent,name,value,size,h,bold)
 local t=node('TextLabel',parent,name,{Size=UDim2.new(1,0,0,h or 24),BackgroundTransparency=1,Text=value or '',TextSize=size or 16,TextColor3=color(colors.text),Font=Enum.Font.RobotoCondensed,TextXAlignment=Enum.TextXAlignment.Left,TextYAlignment=Enum.TextYAlignment.Center,TextWrapped=true,BorderSizePixel=0})
 font(t,Enum.Font.TitilliumWeb,if bold then Enum.FontWeight.Bold else Enum.FontWeight.Medium)
 return t
end
local function button(parent,name,value,h,fn)
 local b=node('TextButton',parent,name,{Size=UDim2.new(1,0,0,h or 36),BackgroundColor3=color('252933'),BorderSizePixel=0,Text=value or '',TextSize=15,TextColor3=color(colors.text),Font=Enum.Font.RobotoCondensed,TextWrapped=true,AutoButtonColor=false,Selectable=true})
 font(b,Enum.Font.TitilliumWeb,Enum.FontWeight.SemiBold)
 corner(b,8);stroke(b,'343841')
 b.Activated:Connect(function()if b:GetAttribute('Disabled') or (modal and not b:IsDescendantOf(modal) and b.Parent.Name~='Tutorial') then return end;if fn then fn() end end)
 return b
end
local function enabled(b,yes)
 b:SetAttribute('Disabled',not yes);b.Selectable=yes and (not modal or b:IsDescendantOf(modal))
 b.TextColor3=color(if yes then colors.text else '8d93a0')
 b.BackgroundColor3=color(if yes then '252933' else '15171d')
end
local function gradient(o,top,bottom)
 o.BackgroundColor3=color('ffffff')
 return node('UIGradient',o,'Surface',{Rotation=90,Color=ColorSequence.new(color(top),color(bottom))})
end
local function mix(a,b,t)
 local function channel(at)return math.floor(tonumber(a:sub(at,at+1),16)*t+tonumber(b:sub(at,at+1),16)*(1-t)+.5)end
 return string.format('%02x%02x%02x',channel(1),channel(3),channel(5))
end
local function triangle(parent,name)
 local f=frame(parent,name,10);f.Size=UDim2.fromOffset(8,10);f.BackgroundTransparency=1
 for x=0,6 do local bar=frame(f,'Line'..x,10-x,colors.text);bar.Position=UDim2.fromOffset(x,x/2);bar.Size=UDim2.fromOffset(1,10-x);bar.ZIndex=parent.ZIndex+1 end
 return f
end
local function list(parent,gap,horizontal)
 return node('UIListLayout',parent,'Layout',{Padding=UDim.new(0,gap or 6),SortOrder=Enum.SortOrder.LayoutOrder,FillDirection=if horizontal then Enum.FillDirection.Horizontal else Enum.FillDirection.Vertical})
end
local function padding(parent,n)node('UIPadding',parent,'Padding',{PaddingLeft=UDim.new(0,n),PaddingRight=UDim.new(0,n),PaddingTop=UDim.new(0,n),PaddingBottom=UDim.new(0,n)})end
-- FontFace-aware bounds, including rich-text emphasis. Cache per control so the
-- 100ms refresh does not repeatedly measure static copy. No unbounded text cache.
local textMeasures=setmetatable({},{__mode='k'})
local measureListeners=setmetatable({},{__mode='k'})
local function measure(o,value,size,width)
 width=math.max(1,width)
 local glyphs=GlyphText.measure(o,value,size,width)
 if glyphs then return Vector2.new(glyphs.width,glyphs.height)end
 size=nativeSize(o,size)
 local key=value..'|'..size..'|'..width..'|'..tostring(o.FontFace)..'|'..tostring(o.RichText)
 local cached=textMeasures[o]
 if not cached or cached.key~=key then
  cached={key=key,bounds=TextService:GetTextSize(string.gsub(value,'<[^>]+>',''),size,fonts[o]or Enum.Font.TitilliumWeb,Vector2.new(width,10000))};textMeasures[o]=cached
  local params=Instance.new('GetTextBoundsParams');params.Text=value;params.Font=o.FontFace;params.Size=size;params.Width=width;params.RichText=o.RichText==true
  local entry=cached
  task.spawn(function()
   local ok,bounds=pcall(function()return TextService:GetTextBoundsAsync(params)end);params:Destroy()
   if ok then
    entry.bounds=bounds
    task.defer(function()
     if textMeasures[o]~=entry then return end
     local ancestor=o
     while ancestor do local refresh=measureListeners[ancestor];if refresh then refresh()end;ancestor=ancestor.Parent end
    end)
   end
  end)
 end
 return cached.bounds
end
typographyChanged=function()
 for object,refresh in pairs(measureListeners)do if object.Parent then refresh()end end
end
local function textHeight(o,width,minimum)
 local glyphs=GlyphText.measure(o,o.Text,cssSize(o),math.max(20,width))
 if glyphs then return math.max(minimum or 0,math.ceil(glyphs.height))end
 local bounds=measure(o,o.Text,cssSize(o),math.max(20,width))
 local line=math.max(1,o.TextSize)
 local lines=math.max(1,math.floor(bounds.Y/line+.5))
 return math.max(minimum or 0,math.ceil(lines*cssSize(o)*(o:GetAttribute('CssLineHeight') or o.LineHeight or 1)))
end
local function autoFrame(parent,name)
 local f=frame(parent,name,0);f.BackgroundTransparency=1;f.AutomaticSize=Enum.AutomaticSize.Y;list(f,6);return f
end
local function paragraph(parent,name,value,size)
 local t=text(parent,name,value,size or 15,0);t.AutomaticSize=Enum.AutomaticSize.Y;return t
end
local systemReduced=false
local s=nil;local tab=1;local mode='1';local prefs={mode='1',fxLow=false,tutorial={},panels={}};local seq=0;local revision=-1;local packetAt=os.clock();local ready=false
local render,changeTab,showCards,showAchievements,showSettings,showReveal,showDialog,layout,showOffline,showDroneChoice,notify
local callbacks={};local modalBindings={};local currentModal='';local viewBindings={};local tooltipTarget=nil
local backdrop=frame(gui,'Backdrop',0,colors.bg)
backdrop.Size=UDim2.fromScale(1,1)
local root=frame(gui,'Root',0,colors.bg)
local function fitSafeArea()
 local top,bottom=GuiService:GetGuiInset()
 root.Position=UDim2.fromOffset(top.X,top.Y)
 root.Size=UDim2.new(1,-top.X-bottom.X,1,-top.Y-bottom.Y)
end
fitSafeArea()
gui:GetPropertyChangedSignal('AbsoluteSize'):Connect(fitSafeArea)
GuiService:GetPropertyChangedSignal('TopbarInset'):Connect(fitSafeArea)
local loadingLabel=text(root,'Loading','Loading your save…',20,50);loadingLabel.Position=UDim2.new(.1,0,.45,0);loadingLabel.Size=UDim2.new(.8,0,0,50);loadingLabel.TextXAlignment=Enum.TextXAlignment.Center;loadingLabel.ZIndex=99
local header=frame(root,'hdr',78,colors.header);header.ZIndex=5
gradient(header,'0f1117','0a0b10')
local energy=button(header,'ebtn','⚡ 10     +0/s',52,function()changeTab(1)end);energy.ZIndex=6;energy.BackgroundColor3=color('3a1c06');textSize(energy,19)
energy.Text='';energy.Edge.Color=color('995c1c');gradient(energy,'3a1c06','1a0c03');energy.Corner.CornerRadius=UDim.new(0,12)
local bolt=frame(energy,'Bolt',26);bolt.BackgroundTransparency=1;bolt.Size=UDim2.fromOffset(26,26);bolt.Position=UDim2.new(0,11,0.5,-13);bolt.ZIndex=7
-- Six native strokes trace the original BOLT path in web/src/icons.js. This
-- critical header control is immediately visible, without lazy image allocation.
do
 local points={{13.5,1.5},{4,14},{11,14},{9.5,22.5},{19,10},{12,10}}
 for i,a in ipairs(points)do
  local b=points[i%#points+1];local dx,dy=(b[1]-a[1])*26/24,(b[2]-a[2])*26/24
  local line=frame(bolt,'Stroke'..i,1.73,'ffd88a');line.AnchorPoint=Vector2.new(.5,.5)
  line.Size=UDim2.fromOffset(math.sqrt(dx*dx+dy*dy),1.73);line.Position=UDim2.fromOffset((a[1]+b[1])*13/24,(a[2]+b[2])*13/24)
  line.Rotation=math.deg(math.atan2(dy,dx));line.ZIndex=7;corner(line,1)
 end
end
local energyAmount=text(energy,'eamt','10',20,27,true);font(energyAmount,Enum.Font.SciFi,Enum.FontWeight.ExtraBold);energyAmount:SetAttribute('GlyphTracking',19.52*.02);energyAmount.Position=UDim2.new(0,44,0.5,-13.5);energyAmount.Size=UDim2.new(1,-102,0,27);energyAmount.TextColor3=color('fff3d6');energyAmount.TextWrapped=false;energyAmount.TextTruncate=Enum.TextTruncate.AtEnd
local energyRate=text(energy,'erate','+0/s',13,22);font(energyRate,Enum.Font.TitilliumWeb,Enum.FontWeight.SemiBold);energyRate.Position=UDim2.new(1,-60,.5,-11);energyRate.Size=UDim2.fromOffset(48,22);energyRate.TextXAlignment=Enum.TextXAlignment.Left;energyRate.TextTruncate=Enum.TextTruncate.AtEnd;energyRate.TextWrapped=false;energyRate.TextColor3=color('ffcf8a')
local tabs=node('ScrollingFrame',header,'tabs',{BackgroundTransparency=1,BorderSizePixel=0,ScrollBarThickness=3,ScrollingDirection=Enum.ScrollingDirection.X,CanvasSize=UDim2.new(),AutomaticCanvasSize=Enum.AutomaticSize.X,Size=UDim2.new(1,-480,0,64)});tabs.ZIndex=6;list(tabs,4,true)
local right=frame(header,'hright',52);right.BackgroundTransparency=1;right.ZIndex=6
local cardButton=button(right,'cardsbtn','🃏 0/2 XP',40,function()
 if s and G.readyPulls(s)>0 then
  seq+=1;local id=seq;callbacks[id]={action='openPulls',run=function(result)if result and #result>0 then showReveal(result)end end}
  action:FireServer({id=id,action='openPulls',args={}})
 else showCards() end
end)
local trophy=button(right,'trophy','',40,function()showAchievements()end)
local trophyIcon=text(trophy,'TrophyIcon','🏆',17.6,26);trophyIcon.Position=UDim2.new(0,8,.5,-13);trophyIcon.Size=UDim2.fromOffset(22,26)
local trophyLabel=text(trophy,'Count','0/35',10.56,18);trophyLabel.Position=UDim2.new(0,36,.5,-9);trophyLabel.Size=UDim2.new(1,-39,0,18);trophyLabel.TextWrapped=false
local menu=button(right,'menu','',40,function()showSettings()end)
local offerSupport
if script:FindFirstChild('Supporter') then
 task.spawn(function()
  local mod=script.Supporter
  offerSupport=require(mod)(game:GetService('MarketplaceService'),Players.LocalPlayer,
   mod.PassId.Value,Enum.InfoType.GamePass,function()
    menu.Edge.Color=color(colors.gold)
    menu.Edge.Thickness=2
    local b=gui:FindFirstChild('SupporterPass',true)
    if b then b.Visible=false end
   end)
 end)
end
local menuLines=frame(menu,'MenuLines',14);menuLines.BackgroundTransparency=1;menuLines.Size=UDim2.fromOffset(13,14);menuLines.Position=UDim2.new(.5,-6.5,.5,-7)
for y=0,2 do local line=frame(menuLines,'Line'..y,2,colors.text);line.Size=UDim2.fromOffset(13,2);line.Position=UDim2.fromOffset(0,y*6)end
gradient(menu,'252933','171a20');trophy.BackgroundColor3=color('1b1e25') -- A UIGradient on a TextButton also tints its glyphs.
local energySelection=frame(energy,'SelectionOutline',0);energySelection.BackgroundTransparency=1;energySelection.Position=UDim2.fromOffset(-2,-2);energySelection.Size=UDim2.new(1,4,1,4);corner(energySelection,14);stroke(energySelection,'ff9a2e',2);energySelection.Edge.Transparency=.47;energySelection.Active=false
local headerRule=frame(header,'ThemeRule',1,'ffffff');headerRule.Position=UDim2.new(0,0,1,-1);headerRule.ZIndex=6
local function themeRule(o)
 local g=node('UIGradient',o,'Fade',{Transparency=NumberSequence.new({NumberSequenceKeypoint.new(0,1),NumberSequenceKeypoint.new(.5,.3),NumberSequenceKeypoint.new(1,1)})})
 return g
end
themeRule(headerRule)
local cardXP=frame(cardButton,'XPFill',0,'7a4dd8');cardXP.Size=UDim2.fromScale(0,1);corner(cardXP,8)
local cardIcon=frame(cardButton,'CardIcon',18);cardIcon.BackgroundTransparency=1;cardIcon.Size=UDim2.fromOffset(12,18);cardIcon.Position=UDim2.new(0,11,.5,-9);stroke(cardIcon,colors.text);corner(cardIcon,1)
local star=text(cardIcon,'Star','★',11,18);star.TextXAlignment=Enum.TextXAlignment.Center
local cardLabel=text(cardButton,'XPText','0/2 XP',11,20);cardLabel.Position=UDim2.new(0,31,.5,-10);cardLabel.Size=UDim2.new(1,-35,0,20);cardLabel.TextWrapped=false;cardLabel.TextTruncate=Enum.TextTruncate.AtEnd
cardButton.Text=''
local claim=button(right,'claimall','⭐ Claim',32,function()seq+=1;action:FireServer({id=seq,action='claimAllXP',args={}})end);claim.Visible=false;textSize(claim,12)
local tabsUI={}
local function send(name,args,cb)
 if not ready then return end;seq+=1;if cb then callbacks[seq]={action=name,run=cb} end;action:FireServer({id=seq,action=name,args=args or {}})
end
local function preference(name,value)
 if name=='mode' then mode=value;prefs.mode=value elseif name=='fxLow' then prefs.fxLow=value
 elseif name=='__skip' then prefs.tutorial[name]=value else prefs.panels[name]=value end
 send('preference',{name=name,value=value})
end
local tooltipFunctions=setmetatable({},{__mode='k'})
local function tooltip(o,fn)
 local first=tooltipFunctions[o]==nil;tooltipFunctions[o]=fn
 if not first then return end
 local function show()tooltipTarget={object=o,value=function()local f=tooltipFunctions[o];return if f then f()else ''end}end
 local function hide()if tooltipTarget and tooltipTarget.object==o then tooltipTarget=nil end end
 o.MouseEnter:Connect(show);o.MouseLeave:Connect(hide)
 if o:IsA('GuiButton')then o.SelectionGained:Connect(show);o.SelectionLost:Connect(hide)end
end
for i,t in ipairs(G.TABS) do
 local b=button(tabs,'tab'..(i-1),'',64,function()
  if not s then return end
  if G.tabUnlocked(s,i) then changeTab(i)
  elseif G.canUnlock(s,i) then send('unlockTab',{i=i},function(got)if got then changeTab(i);showReveal(got,t.icon..' '..t.cur..' unlocked!','Nice')end end)end
 end);b.Size=UDim2.fromOffset(78,64);b.ZIndex=6
 local icon=text(b,'Icon',t.icon,20,24);icon.Position=UDim2.fromOffset(0,5);icon.TextXAlignment=Enum.TextXAlignment.Center;icon.ZIndex=7
 local tabArt=frame(b,'Emblem',24);tabArt.BackgroundTransparency=1;tabArt.Position=UDim2.new(.5,-11,0,5);tabArt.Size=UDim2.fromOffset(22,22);tabArt.ZIndex=7;Art.attach(tabArt,'tab_'..(i-1))
 local name=text(b,'TabName',t.cur,12,17);font(name,Enum.Font.SciFi,Enum.FontWeight.Bold);name:SetAttribute('GlyphTracking',12.8*.02);textSize(name,12.8);name.Position=UDim2.fromOffset(0,29);name.TextXAlignment=Enum.TextXAlignment.Center;name.ZIndex=7
 local amount=text(b,'Amount','',11,18);amount.Position=UDim2.fromOffset(0,47);amount.TextXAlignment=Enum.TextXAlignment.Center;amount.ZIndex=7
 gradient(b,'1c1f27','111318')
 tabsUI[i]={button=b,icon=icon,art=tabArt,name=name,amount=amount}
 tooltip(b,function()if not s then return '' end;return if G.tabUnlocked(s,i) then V.tabName(i)..': '..fmt(s.cur[i]) elseif G.nextTab(s)==i then '🔒 '..V.tabName(i)..' unlocks at '..(if i==8 then 'AI research: Space Travel, or 1M Intelligence' else '🃏 unlock pack: '..fmt(G.unlockCost(s,i))..' ⚡ (click the tab)') else '🔒 Locked' end)
end
local droneBuff=text(root,'dronebuff','',14,24);droneBuff.TextColor3=color(colors.gold);droneBuff.TextXAlignment=Enum.TextXAlignment.Center
local pane=node('ScrollingFrame',root,'panes',{BackgroundTransparency=1,BorderSizePixel=0,ScrollBarThickness=5,CanvasSize=UDim2.new(),AutomaticCanvasSize=Enum.AutomaticSize.Y,ScrollingDirection=Enum.ScrollingDirection.Y})
local content=autoFrame(pane,'pane0');content.AnchorPoint=Vector2.new(.5,0);content.Position=UDim2.fromScale(.5,0);content.Size=UDim2.new(1,-32,0,0);node('UISizeConstraint',content,'MaxWidth',{MaxSize=Vector2.new(1100,1000000)})
local era=frame(content,'era',148,'101418');corner(era,12);stroke(era,'644323');era.ClipsDescendants=true;era.LayoutOrder=0
local eraImage=frame(era,'Scene',148);eraImage.BackgroundTransparency=1;eraImage.Size=UDim2.new(.75,0,1,0);eraImage.Position=UDim2.fromScale(.25,0)
local eraArt=Art.attach(eraImage,'era_energy')
local shade=frame(era,'Shade',148,'101418');shade.Size=UDim2.fromScale(1,1);shade.ZIndex=2
node('UIGradient',shade,'Fade',{Transparency=NumberSequence.new({NumberSequenceKeypoint.new(0,0),NumberSequenceKeypoint.new(.25,0),NumberSequenceKeypoint.new(.48,1/3),NumberSequenceKeypoint.new(.74,1),NumberSequenceKeypoint.new(1,1)})})
local eraSmall=text(era,'EraNumber','FROM DIRT TO AI / ERA 01',13,22,true);eraSmall.Position=UDim2.fromOffset(24,24);eraSmall.Size=UDim2.new(1,-48,0,22);eraSmall.ZIndex=3
local eraTitle=text(era,'Heading',V.chapters[1][1],36,48,true);font(eraTitle,Enum.Font.Merriweather,Enum.FontWeight.Bold);eraTitle.Position=UDim2.fromOffset(24,48);eraTitle.Size=UDim2.new(1,-48,0,48);eraTitle.ZIndex=3;eraTitle:SetAttribute('CssLineHeight',1.1)
local eraDesc=text(era,'Description',V.chapters[1][2],17,38);eraDesc.Position=UDim2.fromOffset(24,94);eraDesc.Size=UDim2.new(.8,-24,0,38);eraDesc.ZIndex=3;font(eraDesc,Enum.Font.TitilliumWeb,Enum.FontWeight.SemiBold);eraDesc.TextColor3=color('e3ddd4');eraTitle.TextColor3=color('fff6e6')
-- Native glyph labels preserve the original caption's CSS letter-spacing and
-- separator margins. Their positions come from DOM text ranges, never pixels.
eraSmall.TextTransparency=1;eraSmall:SetAttribute('GlyphDisabled',true)
local captionGlyphs={}
for n,glyph in ipairs(FontMetrics.caption)do
 local label=text(eraSmall,'Glyph'..n,glyph.text,14.1667,18,true)
 label.Position=UDim2.fromOffset(glyph.x,0);label.Size=UDim2.fromOffset(math.max(12,glyph.width*1.8),18)
 label.TextWrapped=false;label:SetAttribute('GlyphTracking',0);GlyphText.opacity(label,1-glyph.opacity);label.ZIndex=3
 captionGlyphs[n]=label
end
local sceneCorners=frame(era,'SceneCorners',0);sceneCorners.BackgroundTransparency=1;sceneCorners.Size=UDim2.fromScale(1,1);sceneCorners.ZIndex=10
for y=0,11 do
 local cut=12-math.sqrt(144-(11.5-y)^2)
 for _,rightSide in ipairs({false,true})do for _,bottom in ipairs({false,true})do
  local mask=frame(sceneCorners,'Mask',1,colors.bg);mask.Size=UDim2.fromOffset(cut,1);mask.ZIndex=10
  mask.Position=UDim2.new(if rightSide then 1 else 0,if rightSide then -cut else 0,if bottom then 1 else 0,if bottom then -y-1 else y)
 end end
end
local eraOutline=frame(era,'Outline',0);eraOutline.BackgroundTransparency=1;eraOutline.Size=UDim2.fromScale(1,1);eraOutline.ZIndex=11;corner(eraOutline,12);stroke(eraOutline,'644323')
local intro=paragraph(content,'intro0','',16);intro.LayoutOrder=1
local energyMult=paragraph(content,'emult','',17);energyMult.TextColor3=color(colors.gold);energyMult.LayoutOrder=2
content.Layout.Padding=UDim.new(0,0)
local afterEra=frame(content,'EraMargin',17);afterEra.BackgroundTransparency=1;afterEra.LayoutOrder=1
intro.LayoutOrder=2;energyMult.LayoutOrder=2
local afterIntro=frame(content,'IntroMargin',17);afterIntro.BackgroundTransparency=1;afterIntro.LayoutOrder=3
local function disclosure(parent,name,title,open,save)
 local wrapper=autoFrame(parent,name);wrapper.Layout.Padding=UDim.new(0,6)
 local body,head,arrow;
 head=button(wrapper,name..'_summary',title,34,function()
  body.Visible=not body.Visible;arrow.Rotation=if body.Visible then 90 else 0
  if save then preference(name,body.Visible)end
 end);head.TextXAlignment=Enum.TextXAlignment.Left;head.BackgroundColor3=color('15191e');padding(head,16)
 arrow=triangle(head,'Chevron');arrow.Position=UDim2.new(0,-17,.5,-5)
 -- Padding reserves the caret without relying on unsupported triangle glyphs.
 head.Padding.PaddingLeft=UDim.new(0,32)
 if parent.Name=='Body' then
  head.BackgroundTransparency=1;head.Edge:Destroy();head.Size=UDim2.new(1,0,0,48);font(head,Enum.Font.SciFi,Enum.FontWeight.Bold);textSize(head,16)
  local rule=frame(head,'Rule',1,'33363b');rule.Position=UDim2.fromOffset(-32,-16);rule.Size=UDim2.new(1,48,0,1)
 end
 body=autoFrame(wrapper,name..'_body');body.Visible=open==true;arrow.Rotation=if body.Visible then 90 else 0
 local function setTitle(v)head.Text=v;arrow.Rotation=if body.Visible then 90 else 0 end
 return {frame=wrapper,head=head,body=body,title=function(v)setTitle(v)end}
end
local milestones=disclosure(content,'msbox','🏁 Milestone bonuses 0/21',false,true);milestones.frame.LayoutOrder=4;milestones.head.Size=UDim2.new(1,0,0,53);textSize(milestones.head,17);milestones.head.BackgroundColor3=color('15191b');milestones.head.Corner.CornerRadius=UDim.new(0,12);milestones.head.Edge.Color=color('282c2f');font(milestones.head,Enum.Font.TitilliumWeb,Enum.FontWeight.Medium)
local afterMilestones=frame(content,'MilestoneMargin',10);afterMilestones.BackgroundTransparency=1;afterMilestones.LayoutOrder=5
local milestoneItems={}
do
 milestones.body.Layout:Destroy()
 local grid=node('UIGridLayout',milestones.body,'Grid',{CellSize=UDim2.fromOffset(230,60),CellPadding=UDim2.fromOffset(6.4,6.4),SortOrder=Enum.SortOrder.LayoutOrder})
 local function fit()local w=math.max(1,milestones.body.AbsoluteSize.X);local n=math.max(1,math.floor((w+6.4)/236.4));grid.CellSize=UDim2.fromOffset((w-6.4*(n-1))/n,60)end
 milestones.body:GetPropertyChangedSignal('AbsoluteSize'):Connect(fit);fit()
end
for n,m in ipairs(G.MILESTONES)do local f=frame(milestones.body,'Milestone'..n,60,'191c23');f.LayoutOrder=n;corner(f,8);local t=text(f,'Text','',14,48);t.Position=UDim2.fromOffset(10,2);t.Size=UDim2.new(1,-20,0,48);local bar=frame(f,'Progress',3,'333333');bar.Position=UDim2.new(0,8,1,-6);bar.Size=UDim2.new(1,-16,0,3);local fill=frame(bar,'Fill',3,colors.gold);milestoneItems[n]={frame=f,text=t,fill=fill}end
local breakthroughs=disclosure(content,'breakthroughs','',false,true);breakthroughs.frame.LayoutOrder=6;local btText=paragraph(breakthroughs.body,'BonusText','',14)
local history=disclosure(content,'logbox','📜 Breakthrough history (0)',false,true);history.frame.LayoutOrder=7;local historyText=paragraph(history.body,'HistoryText','',14)
local units=autoFrame(content,'units');units.LayoutOrder=8;units.Layout.Padding=UDim.new(0,7.2)
local rows={}
local floaters=0
local function pulse(object)
 if prefs.fxLow then return end
 local scale=object:FindFirstChild('PulseScale') or node('UIScale',object,'PulseScale',{Scale=1})
 scale.Scale=1.06;TweenService:Create(scale,TweenInfo.new(.28,Enum.EasingStyle.Back),{Scale=1}):Play()
end
local function floater(row,value)
 if prefs.fxLow or floaters>=14 then return end;floaters+=1
 local t=text(row,'floater',value,16,26,true);t.Size=UDim2.fromOffset(200,26);t.Position=UDim2.new(.5,0,0,30);t.TextColor3=color(V.themes[tab][2]);t.ZIndex=15
 t:SetAttribute('GlyphDisabled',true) -- Native text owns this short-lived fade tween.
 local tween=TweenService:Create(t,TweenInfo.new(1.15,Enum.EasingStyle.Quad),{Position=t.Position-UDim2.fromOffset(0,38),TextTransparency=1});tween:Play();tween.Completed:Once(function()t:Destroy();floaters-=1 end)
end
for k=1,12 do
 local row=frame(units,'c0_'..(k-1),106);row.LayoutOrder=k;corner(row,10);local edge=stroke(row,'644323')
 local orb=button(row,'r0_'..(k-1),'',70,function()
  if not s then return end
  if G.pendingXP(s,tab,k)>0 then send('claimXP',{i=tab,k=k})else send('startCycle',{i=tab,k=k})end;pulse(row)
 end);orb.Position=UDim2.fromOffset(10,17);orb.Size=UDim2.fromOffset(70,70);orb.BackgroundColor3=color('25282f');orb.Corner.CornerRadius=UDim.new(1,0)
 orb.Edge:Destroy()
 local ring={}
 for j=1,2 do
  local clip=frame(orb,'ArcHalf'..j,0);clip.BackgroundTransparency=1;clip.ClipsDescendants=true
  clip.Size=UDim2.fromScale(.5,1);clip.Position=UDim2.fromScale(j==1 and .5 or 0,0)
  local disk=frame(clip,'Arc',0,'ffffff');disk.Size=UDim2.fromScale(2,1);disk.Position=UDim2.fromScale(j==1 and -1 or 0,0);corner(disk,100)
  local mask=Instance.new('UIGradient');mask.Transparency=NumberSequence.new({NumberSequenceKeypoint.new(0,0),NumberSequenceKeypoint.new(.499,0),NumberSequenceKeypoint.new(.501,1),NumberSequenceKeypoint.new(1,1)});mask.Parent=disk
  ring[j]={disk=disk,mask=mask}
 end
 local center=frame(orb,'Center',62,'15191f');center.Size=UDim2.fromOffset(62,62);center.Position=UDim2.fromOffset(4,4);corner(center,100);gradient(center,'614424','15191f')
 local icon=frame(center,'Icon',44);icon.BackgroundTransparency=1;icon.Size=UDim2.fromOffset(44,44);icon.Position=UDim2.fromOffset(9,8);Art.attach(icon,'icon_0_'..(k-1))

 local claimPulse=frame(orb,'ClaimPulse',70);claimPulse.BackgroundTransparency=1;claimPulse.AnchorPoint=Vector2.new(.5,.5);claimPulse.Position=UDim2.fromScale(.5,.5);claimPulse.Size=UDim2.fromScale(1,1);corner(claimPulse,100);stroke(claimPulse,'fff1b0',2);claimPulse.Visible=false
 local countLabel=text(orb,'n0_'..(k-1),'0',12,20,true);countLabel.BackgroundTransparency=0;countLabel.BackgroundColor3=color('0b0c10');countLabel.Size=UDim2.fromOffset(23,17);countLabel.AnchorPoint=Vector2.new(.5,0);countLabel.Position=UDim2.new(.5,0,1,-11);countLabel.TextXAlignment=Enum.TextXAlignment.Center;countLabel.ZIndex=3;corner(countLabel,7);stroke(countLabel,'ff9a2e')
 local mid=frame(row,'mid',98);mid.Position=UDim2.fromOffset(94,4);mid.Size=UDim2.new(1,-106,1,-8);mid.BackgroundTransparency=1;mid.ClipsDescendants=true
 local name=text(mid,'h0_'..(k-1),G.TABS[1].units[k],16,24,true);name.Size=UDim2.new(.5,0,0,24);font(name,Enum.Font.SciFi,Enum.FontWeight.Bold);name.TextWrapped=false;name.TextTruncate=Enum.TextTruncate.AtEnd;name.TextColor3=color('ffffff')
 local detail=text(mid,'d0_'..(k-1),'',12,24);detail.Position=UDim2.fromScale(.5,0);detail.Size=UDim2.new(.5,0,0,24);detail.TextXAlignment=Enum.TextXAlignment.Right;detail.TextWrapped=false;detail.TextTruncate=Enum.TextTruncate.AtEnd;detail.TextColor3=color(colors.muted)
 local cycle=button(mid,'cy0_'..(k-1),'',24,function()send('startCycle',{i=tab,k=k});pulse(orb)end);cycle.Position=UDim2.fromOffset(0,28);cycle.BackgroundColor3=color('090b0e');cycle.ClipsDescendants=true;textSize(cycle,13)
 local fill=frame(cycle,'cyf0_'..(k-1),24,'ffffff');fill.Size=UDim2.fromScale(0,1);corner(fill,12)
 node('UIGradient',fill,'Gradient',{Color=ColorSequence.new(color('7a3208'),color('ffd88a'))})
 local cycleText=text(cycle,'cyt0_'..(k-1),'',13,24,true);cycleText.TextXAlignment=Enum.TextXAlignment.Center;cycleText.ZIndex=4;cycleText.TextWrapped=false;cycleText.TextTruncate=Enum.TextTruncate.AtEnd
 local buy=button(mid,'b0_'..(k-1),'',34,function()send('buy',{i=tab,k=k,want=if mode=='max' then 'max' else tonumber(mode)});pulse(orb)end);buy.Position=UDim2.fromOffset(0,58);buy.Size=UDim2.new(1,-65,0,34);buy.TextXAlignment=Enum.TextXAlignment.Left;textSize(buy,15);font(buy,Enum.Font.TitilliumWeb,Enum.FontWeight.Bold)
 buy:SetAttribute('GlyphInset',1);buy.Corner.CornerRadius=UDim.new(0,10);buy.Edge.Color=color('ffd88a');buy.Edge.Transparency=.45
 buy:SetAttribute('GlyphTracking',15.2*.03);padding(buy,12);buy.Padding.PaddingTop=UDim.new(0,6.72);buy.Padding.PaddingBottom=UDim.new(0,13.72)
 local buyFill=frame(buy,'CostProgress',3,'ffffff');buyFill.Position=UDim2.new(0,1,1,2);buyFill.Size=UDim2.new(0,0,0,4);corner(buyFill,2);node('UIGradient',buyFill,'Gradient',{Color=ColorSequence.new(color('7a3208'),color('ff9a2e'))})
 local mult=text(mid,'m0_'..(k-1),'',12,34);mult.Position=UDim2.new(1,-60,0,58);mult.Size=UDim2.fromOffset(60,34);mult.TextColor3=color(colors.gold);mult.TextXAlignment=Enum.TextXAlignment.Right
 tooltip(mult,function()if not s then return '' end;local p=G.rateParts(s,tab,k);local parts={};for _,key in ipairs({'ach','lucky','ad','fork','energy','gen','unit','tab','all','legacy','tree'})do if p[key]:gt(1)then table.insert(parts,key..' x'..fmt(p[key]))end end;return table.concat(parts,' · ')end)
 tooltip(detail,function()return detail.Text end)
 -- The reference's quantity input is CSS-hidden; do not invent a secondary-click UI.
 rows[k]={frame=row,orb=orb,icon=icon,count=countLabel,name=name,detail=detail,cycle=cycle,fill=fill,cycleText=cycleText,buy=buy,buyFill=buyFill,mult=mult,ring=ring,claimPulse=claimPulse,edge=edge,mid=mid,fx=nil}
end
local footer=node('ScrollingFrame',root,'ftr',{BackgroundColor3=color('0b0c11'),BorderSizePixel=0,ScrollBarThickness=4,CanvasSize=UDim2.new(),AutomaticCanvasSize=Enum.AutomaticSize.Y,ZIndex=5})
local footerContent=autoFrame(footer,'FooterContent');footerContent.Size=UDim2.new(1,-20,0,0);footerContent.Position=UDim2.fromOffset(10,8);footerContent.ZIndex=6
gradient(footer,'111319','0b0c11')
local footerRule=frame(footer,'ThemeRule',1,'ffffff');footerRule.ZIndex=6;themeRule(footerRule)
local powers=autoFrame(footerContent,'fpowers');local abilities=autoFrame(footerContent,'fab')
for _,f in ipairs({footerContent,powers,abilities})do f.Layout:Destroy();f.AutomaticSize=Enum.AutomaticSize.None end
local modes=frame(footerContent,'buymode',34,'0a0b0f');modes.Size=UDim2.fromOffset(167,35.2);corner(modes,11);stroke(modes,'24262b');padding(modes,3);list(modes,2,true)
local modeButtons={}
for _,m in ipairs({'1','10','100','max'})do local b=button(modes,'mode'..m,if m=='max' then 'Max' else 'x'..m,32,function()preference('mode',m);if render then render()end end);b.Size=UDim2.fromOffset(({['1']=30,['10']=36,['100']=43,max=43})[m],28);textSize(b,13);b.Edge:Destroy();b.TextColor3=color('9aa0ab')
 -- Put the gradient behind the glyph layer: a gradient on TextButton tints text.
 local surface=frame(b,'ModeSurface',0,'ffffff');surface.Size=UDim2.fromScale(1,1);surface.ZIndex=0;surface.Active=false;corner(surface,8);gradient(surface,'b36c20','593610');surface.Visible=false
 modeButtons[m]=b end
local function bind(fn)table.insert(viewBindings,fn)end
local function costButton(parent,id,label,cost,have,rate,fn)
 local b=button(parent,id,'',46,fn);b.TextYAlignment=Enum.TextYAlignment.Top;padding(b,9);b.Padding.PaddingTop=UDim.new(0,6.4);b.Padding.PaddingBottom=UDim.new(0,0)
 local pb=frame(b,'Progress',14,'13151a');pb.Position=UDim2.new(0,0,1,-20.4);pb.Size=UDim2.new(1,0,0,14);corner(pb,3)
 local fill=frame(pb,'Fill',14,'ffffff');node('UIGradient',fill,'Gradient',{Color=ColorSequence.new(color(V.themes[tab][3]),color(V.themes[tab][2]))});corner(fill,3)
 local percent=text(pb,'Percent','',11,14);percent.Size=UDim2.fromScale(1,1);percent.TextXAlignment=Enum.TextXAlignment.Center;percent.ZIndex=2
 local function refresh()
  if not s then return end;local c,h,r=G.D(cost()),G.D(have()),G.D(rate and rate() or 0);local ok=h:gte(c);local pct=if c:gt(0)then math.min(1,h:div(c):toNumber())else 1
  enabled(b,ok);b.Text=(if ok then '' else "Can't buy: ")..label();fill.Size=UDim2.fromScale(pct,1);pb.Visible=true
  percent.Text=math.floor(pct*100)..'%'..(if not ok and r:gt(0)then ' '..clock(c:sub(h):div(r):toNumber())else '')
  tooltip(b,function()return math.floor(pct*100)..'%'..(if not ok and r:gt(0)then ' '..clock(c:sub(h):div(r):toNumber())else '')end)
 end
 return b,refresh
end
local function rebuildFooter()
 for _,container in ipairs({powers,abilities})do for _,child in ipairs(container:GetChildren())do if child:IsA('GuiObject')then child:Destroy()end end end
 viewBindings={}
 if tab==1 then local hint=paragraph(powers,'fhint','',17);hint.TextColor3=color('8e8d8b');hint:SetAttribute('GlyphTracking',.14); -- Fixed reference advance calibration: -0.03px per gap, original glyphs unchanged.
 hint:SetAttribute('CssLineHeight',22/17);hint.LineHeight=22/17;hint.TextYAlignment=Enum.TextYAlignment.Top;bind(function()hint.Text='⚡ production x'..fmt(G.energyMult(s))..'. Every resource tab has its own power down here: Card pull, Steel Drill, Sensors, Microcontrollers, Data Centers.'end)
 else
  local i=tab;local t=G.TABS[i]
  local _,refresh=costButton(powers,'eup'..(i-1),function()return '🔌 Energy upgrade #'..(s.eup[i]+1)..': ⚡ x2 — '..fmt(G.eupCost(s,i))..' '..t.cur end,function()return G.eupCost(s,i)end,function()return s.cur[i]end,function()return G.resRate(s,i)end,function()send('buyEup',{i=i})end);bind(refresh)
  local pid=({[2]='brick',[3]='drill',[5]='micro',[6]='dc'})[i]
  if pid then
   local P=G.POWERS[pid]
   local function effect()local l=G.powerLvl(s,pid);return if pid=='brick' then l..' pulled' elseif pid=='drill' then 'warp '..math.floor(G.drillSec(s)/60+.5)..' min' elseif pid=='micro' then math.floor(100*G.luckyChance(s)+.5)..'% lucky → output x'..string.format('%.2f',G.luckyMult(s):toNumber())else 'Power x'..string.format('%.2f',G.dcMult(s))end
   local b,f=costButton(powers,'pw_'..pid,function()
    local l=G.powerLvl(s,pid);local eff=effect()
    return P.icon..' '..P.name..' L'..l..' ('..eff..') → L'..(l+1)..': '..fmt(G.powerCost(s,pid))..' '..t.cur
   end,function()return G.powerCost(s,pid)end,function()return s.cur[i]end,function()return G.resRate(s,i)end,function()send('buyPower',{name=pid})end)
   bind(function()f();if G.powerLvl(s,pid)>=P.max then b.Text=P.icon..' '..P.name..' L'..P.max..' (max): '..effect();b.Progress.Visible=false;enabled(b,false)end end)
  end
  if i==4 then
   local hint=paragraph(powers,'sensortxt','',14);bind(function()hint.Text='📡 Sensors: auto-buy the highest-tier eligible unit of a tab once per second, using at most 10% of ⚡. Next sensor: '..fmt(G.sensorCost(s))..' Silicon'end)
   local sensorGrid=frame(powers,'sensors',72);sensorGrid.BackgroundTransparency=1
   for j,tb in ipairs(G.TABS)do local b=button(sensorGrid,'sn'..(j-1),'',32,function()send(if s.sensor[j]then 'toggleSensor' else 'buySensor',{i=j})end);b.LayoutOrder=j;textSize(b,12)
    bind(function()b.Visible=G.tabUnlocked(s,j);b.Text=tb.icon..' '..V.tabName(j)..': '..(if s.sensor[j]then (if s.sensorOn[j]then 'ON' else 'off')else 'buy');enabled(b,s.sensor[j]or s.cur[4]:gte(G.sensorCost(s)));if s.sensor[j]and s.sensorOn[j]then b.BackgroundColor3=color('226644')end end)
   end
  end
  if i==7 then
   local _,f=costButton(powers,'research',function()return '🔬 AI Research → breakthrough #'..(s.research+1)..': '..fmt(G.researchCost(s))..' Intelligence'end,function()return G.researchCost(s)end,function()return s.cur[7]end,function()return G.resRate(s,7)end,function()send('research')end);bind(f)
   local teaser=paragraph(powers,'teaser','🔒 🧬 New Industries (coming soon): Biotech, Space, Finance',14);teaser.TextColor3=color(colors.muted)
  end
 end
 local powerText=paragraph(abilities,'powertxt','',14)
 bind(function()powerText.Visible=G.tabUnlocked(s,6);powerText.Text='🔋 '..math.floor(s.power or 0)..'/'..G.powerCap(s)..'  +'..string.format('%.2f',G.powerRate(s))..'/s'end)
 local abrow=frame(abilities,'abilities',44);abrow.BackgroundTransparency=1;
 bind(function()abrow.Visible=G.tabUnlocked(s,3)or G.tabUnlocked(s,6)end)
 for _,a in ipairs(G.ABILITIES)do local b=button(abrow,'ab_'..a.id,'',42,function()send('useAbility',{name=a.id})end);textSize(b,13);tooltip(b,function()return a.desc end)
  bind(function()b.Visible=G.tabUnlocked(s,6);local left,cd=G.buffLeft(s,a.id),G.cooldownLeft(s,a.id);b.Text=a.name..' ('..a.cost..'🔋)\n'..(if left>0 then 'active '..math.ceil(left)..'s' elseif cd>0 then 'cooldown '..math.ceil(cd)..'s' else 'ready');enabled(b,(s.power or 0)>=a.cost and cd<=0);if left>0 then b.BackgroundColor3=color('5530b8')end end)
 end
 local drill=button(abrow,'drillgo','',42,function()local i=tab;local before=s.cur[i];send('useDrill',{i=i},function(result)if result then notify('🔩 Warped '..V.tabName(i)..' '..math.floor(G.drillSec(s)/60+.5)..' min','+'..fmt(s.cur[i]:sub(before):max(0))..' '..(if i==1 then '⚡'else G.TABS[i].cur))end end)end)
 bind(function()local cd=G.cooldownLeft(s,'drill');drill.Visible=G.tabUnlocked(s,3);drill.Text='🔩 Steel Drill: warp '..V.tabName(tab)..' '..math.floor(G.drillSec(s)/60+.5)..' min\n'..(if cd>0 then 'cooldown '..clock(cd)else fmt(G.drillCost(s))..' Ore');enabled(drill,cd<=0 and s.cur[3]:gte(G.drillCost(s)))end)
end
local toasts=autoFrame(root,'toasts');toasts.AnchorPoint=Vector2.new(1,0);toasts.Position=UDim2.new(1,-12,0,88);toasts.Size=UDim2.fromOffset(300,0);toasts.ZIndex=90
notify=function(title,body,duration,portrait)
 local visible={};for _,child in ipairs(toasts:GetChildren())do if child:IsA('Frame')then table.insert(visible,child)end end;if #visible>=5 then visible[1]:Destroy()end
 local f=frame(toasts,'Toast',if portrait then 80 else 98,'211b10');f.ZIndex=90;corner(f,10);stroke(f,colors.gold)
 local titleText=text(f,'Title',title,16,34,true);titleText.Position=UDim2.fromOffset(if portrait then 66 else 12,6);titleText.Size=UDim2.new(1,if portrait then -74 else -24,0,34);titleText.ZIndex=91;titleText.TextColor3=color(colors.gold)
 local desc=text(f,'Body',body,13,48);desc.Position=UDim2.fromOffset(if portrait then 66 else 12,37);desc.Size=UDim2.new(1,if portrait then -74 else -24,0,45);desc.ZIndex=91
 if portrait then local im=frame(f,'Portrait',50);im.Size=UDim2.fromOffset(50,50);im.Position=UDim2.fromOffset(8,12);im.ZIndex=91;Art.attach(im,portrait)end
 if not prefs.fxLow then pulse(f)end
 task.delay(duration or 4,function()if f.Parent then f:Destroy()end end)
end
local tip=frame(root,'Tooltip',48,'252933');tip.Size=UDim2.fromOffset(320,48);tip.Visible=false;tip.ZIndex=150;corner(tip,8);padding(tip,8);local tipText=text(tip,'Text','',13,32);tipText.Size=UDim2.fromScale(1,1);tipText.ZIndex=151
local function closeModal()
 local wasOpen=modal~=nil;local dismiss=modalDismiss;modalDismiss=nil
 if modal then modal:Destroy();modal=nil end;currentModal='';modalBindings={}
 if wasOpen then send('presence',{modal=false,focused=windowFocused})end
 if dismiss then dismiss()end
 for _,o in ipairs(root:GetDescendants())do if o:IsA('GuiButton')then o.Selectable=not o:GetAttribute('Disabled')end end
 GuiService.SelectedObject=if previousSelection and previousSelection.Parent then previousSelection else nil
end
local function modalShell(name,title,width,height)
 local selected=GuiService.SelectedObject;closeModal();previousSelection=selected;currentModal=name
 for _,o in ipairs(root:GetDescendants())do if o:IsA('GuiButton')then o.Selectable=false end end
 modal=frame(root,name,0,'000000');modal.Size=UDim2.fromScale(1,1);modal.BackgroundTransparency=.18;modal.ZIndex=100
 local backdrop=button(modal,'Backdrop','',0,closeModal);backdrop.Size=UDim2.fromScale(1,1);backdrop.BackgroundTransparency=1;backdrop.Edge:Destroy();backdrop.ZIndex=100
 local panel=frame(modal,'Dialog',height,'191c25');panel.AnchorPoint=Vector2.new(.5,.5);panel.Position=UDim2.fromScale(.5,.5);panel.Size=UDim2.new(.94,0,0,height);node('UISizeConstraint',panel,'Limit',{MaxSize=Vector2.new(width,height)});corner(panel,18);stroke(panel,'343841');panel.ZIndex=101;panel.Active=true
 gradient(panel,'191c25','0f1117')
 local pad=if root.AbsoluteSize.X<=540 then 14.6 else 25
 local scroll=node('ScrollingFrame',panel,'Scroll',{Position=UDim2.fromOffset(pad,pad),Size=UDim2.new(1,-2*pad,1,-2*pad),BackgroundTransparency=1,BorderSizePixel=0,ScrollBarThickness=5,CanvasSize=UDim2.new(),AutomaticCanvasSize=Enum.AutomaticSize.Y,ZIndex=102})
 local body=autoFrame(scroll,'Body');body.Size=UDim2.new(1,0,0,0);body.ZIndex=102
 local titleText=text(body,'Title',title,20,25,true);font(titleText,Enum.Font.SciFi,Enum.FontWeight.Bold);titleText.Size=UDim2.new(1,-24,0,25);titleText.AutomaticSize=Enum.AutomaticSize.Y;titleText.ZIndex=103
 local x=button(panel,'Close','×',32,closeModal);x.Position=UDim2.new(1,-40,0,10);x.Size=UDim2.fromOffset(28,28);x.ZIndex=105;if UserInputService.GamepadEnabled then GuiService.SelectedObject=x end
 local function fitModal()
  local measured=body.Layout.AbsoluteContentSize.Y+2*pad
  panel:SetAttribute('DesiredHeight',math.max(120,measured))
  panel.Size=UDim2.new(.94,0,0,math.min(height,root.AbsoluteSize.Y-24,math.max(120,measured)))
 end
 body.Layout:GetPropertyChangedSignal('AbsoluteContentSize'):Connect(fitModal)
 task.defer(fitModal)
 -- ZIndexBehavior=Sibling keeps all descendants of this panel above backdrop.
 send('presence',{modal=true,focused=windowFocused})
 return body,titleText,panel
end
local function modalBind(fn)table.insert(modalBindings,fn);fn()end
showDialog=function(title,buttons,build)
 local body=modalShell('dialog',title,650,math.min(480,root.AbsoluteSize.Y-24))
 if build then build(body,closeModal)end
 for _,b in ipairs(buttons or {})do local buttonObj=button(body,b.id or b.label,b.label,40,function()if b.skipDismiss then modalDismiss=nil end;closeModal();if b.fn then b.fn()end end);if b.disabled then enabled(buttonObj,false)end end
end
local function gridCards(parent,name,ids)
 local reveal=name=='flipgrid';local records={}
 local grid=frame(parent,name,0);grid.BackgroundTransparency=1;grid.AutomaticSize=Enum.AutomaticSize.Y
 local layoutGrid=node('UIGridLayout',grid,'Grid',{CellSize=UDim2.fromOffset(160,420),CellPadding=UDim2.fromOffset(10,10),SortOrder=Enum.SortOrder.LayoutOrder})
 local function fit()
  local w=math.max(1,grid.AbsoluteSize.X);local gap=if reveal then 12.8 else 10
  local columns=if reveal then math.max(1,math.min(#ids,math.floor((w+gap)/(180+gap))))else math.max(1,math.floor((w+gap)/155))
  local width=(w-gap*(columns-1))/columns;if reveal then width=math.min(180,width)end
  local height=0
  for _,record in ipairs(records)do
   local h=width+8
   for _,id in ipairs({'Meta','Person','Epithet','Subject','Effect','Flavor','Progress'})do local label=record.card:FindFirstChild(id);if label and label.Visible then h+=textHeight(label,width-16,cssSize(label)+5)+4 end end
   record.noteHeight=if record.note then textHeight(record.note,width,20)+8 else 0
   height=math.max(height,h+16+record.noteHeight)
  end
  layoutGrid.CellPadding=UDim2.fromOffset(gap,gap);layoutGrid.HorizontalAlignment=if reveal then Enum.HorizontalAlignment.Center else Enum.HorizontalAlignment.Left
  layoutGrid.CellSize=UDim2.fromOffset(width,height)
  for _,record in ipairs(records)do if reveal then
   record.card.Size=UDim2.new(1,0,1,-record.noteHeight)
   if record.note then record.note.Position=UDim2.new(0,0,1,-record.noteHeight+4);record.note.Size=UDim2.new(1,0,0,record.noteHeight-4)end
  end end
 end
 measureListeners[grid]=fit;grid:GetPropertyChangedSignal('AbsoluteSize'):Connect(fit);fit()
 for order,entry in ipairs(ids)do
  local id=if type(entry)=='string'then entry else entry.id;local c=G.CARD[id];local level=G.cardLevel(s,id);local n=s.cards[id]or 0;local grade=if level>=10 then 'legendary'elseif level>=5 then 'epic'else c.rarity
  local holder=grid
  if reveal then holder=frame(grid,'Reveal_'..id,420);holder.BackgroundTransparency=1;holder.LayoutOrder=order end
  local card=frame(holder,'Card_'..id,420,'1b2026');card.LayoutOrder=order;corner(card,9);stroke(card,if grade=='legendary'then 'd9b375'elseif grade=='epic'then 'b79ad9'elseif grade=='rare'then '78a9d8'else '4e555c');padding(card,8)
  local imageBox=frame(card,'Portrait',160,'25282b');imageBox.Size=UDim2.new(1,0,0,160);corner(imageBox,5);imageBox.ClipsDescendants=true;Art.attach(imageBox,id)
  local meta=text(card,'Meta',string.upper(G.TABS[c.i].cur),11,22,true);meta.TextColor3=color(V.themes[c.i][2])
  local rarity=text(meta,'Rarity',string.upper(grade),11,22,true);rarity.Size=UDim2.fromScale(1,1);rarity.TextXAlignment=Enum.TextXAlignment.Right;rarity.TextColor3=color('d5dbe2')
  local who=text(card,'Person',c.who,19,28,true);font(who,Enum.Font.Merriweather,Enum.FontWeight.Bold)
  local epithet=text(card,'Epithet',c.epithet or '',12,30);epithet.TextColor3=color('c0c9d2');epithet.Visible=c.epithet~=nil and c.epithet~=''
  local subject=text(card,'Subject',if c.rarity=='rare'then G.TABS[c.i].cur..' Logistics'else G.TABS[c.i].units[c.k],15,36,true);subject.TextColor3=color(V.themes[c.i][2])
  local effect=text(card,'Effect',c.desc,13,48)
  local flavor=text(card,'Flavor',c.flavor,13,58);flavor.TextColor3=color('b7bec8')
  local progress=text(card,'Progress','Lv '..level,12,25,true)
  local copies=text(progress,'CopiesProgress',n..'/'..G.copiesFor(level+1)..' copies',12,25,true);copies.Size=UDim2.fromScale(1,1);copies.TextXAlignment=Enum.TextXAlignment.Right
  local record={card=card};table.insert(records,record)
  if reveal and type(entry)=='table' and entry.up then
   record.note=text(holder,'LevelUp',if entry.level==1 and c.rarity=='common'then '⚙️ Now automated!'else '⬆ Level '..entry.level..'!',15,24)
   record.note.TextColor3=color(colors.gold);record.note.TextXAlignment=Enum.TextXAlignment.Center
  end
  local function resize()local w=card.AbsoluteSize.X-16;imageBox.Size=UDim2.fromOffset(w,w);local y=w+5;for _,t in ipairs({meta,who,epithet,subject,effect,flavor,progress})do if t.Visible then local h=textHeight(t,w,cssSize(t)+5)+4;t.Size=UDim2.new(1,0,0,h);t.Position=UDim2.fromOffset(0,y);y+=h end end;progress.Position=UDim2.new(0,0,1,-progress.Size.Y.Offset)end
  measureListeners[card]=resize;card:GetPropertyChangedSignal('AbsoluteSize'):Connect(resize);resize()
  if type(entry)=='table' and entry.n and entry.n>1 then local badge=text(imageBox,'Copies','×'..entry.n,18,26,true);badge.BackgroundTransparency=0;badge.BackgroundColor3=color(colors.gold);badge.TextColor3=color('111111');badge.Size=UDim2.fromOffset(46,26);badge.Position=UDim2.new(1,-50,0,4);badge.TextXAlignment=Enum.TextXAlignment.Center;badge.ZIndex=3;corner(badge,7)end
  if type(entry)=='table'and entry.up then tooltip(card,function()return if level==1 and c.rarity=='common'then '⚙️ Now automated!'else '⬆ Level '..level..'!'end)end
 end
 fit();return grid
end
showReveal=function(got,title,label)
 local by,merged={},{}
 for _,g in ipairs(got)do if by[g.id]then local a=by[g.id];a.n+=1;a.up=a.up or g.up;a.level=math.max(a.level,g.level)else local a=table.clone(g);a.n=1;by[g.id]=a;table.insert(merged,a)end end
 local body=modalShell('reveal',title or '🃏 '..#got..' new card'..(if #got>1 then 's'else '')..'!',900,root.AbsoluteSize.Y-24)
 gridCards(body,if label then 'unlockGrid'else 'flipgrid',merged)
 if label then for _,g in ipairs(got)do if g.up then paragraph(body,'LevelUp','⬆ Level up!');break end end end
 button(body,'Collect',label or 'Collect',40,closeModal)
end
showCards=function()
 if not s then return end
 local body=modalShell('cardmodal','Card collection',900,root.AbsoluteSize.Y-24)
 paragraph(body,'Instructions','Every unit tier you reach (25, 50, 100, 200… owned) gives 1 XP: the ring turns solid gold, tap the orb (or ⭐ Claim) to collect, stacked tiers all at once. When XP reaches the pull cost the 🃏 button turns gold: click it to open 3 cards. The cost grows 7% with every pull ever made. Your first pull is always Prometheus · Campfire. Lv1 (1 copy) makes that unit run on its own (no card = tap to run); each further level (3, 6, 10… copies) doubles its speed, up to Lv20 (x524,288); maxed cards stop dropping. Logistics cards cut what a tab eats from the tab below. Cards are permanent. Frames upgrade with level: Lv5 epic, Lv10 legendary.',17)
 local owned={};for _,c in ipairs(G.CARDS)do if s.cards[c.id]then table.insert(owned,c.id)end end
 local collection=disclosure(body,'collection','Collection '..#owned..'/'..#G.CARDS..' · XP '..math.floor(s.xp or 0)..'/'..G.pullCost(s)..' to next pull · '..(s.pullsTotal or 0)..' pulls so far',prefs.panels.collection~=false,true)
 gridCards(collection.body,'collectionGrid',owned)
 local index=disclosure(body,'index','Card index',prefs.panels.index==true,true)
 for i,t in ipairs(G.TABS)do
  paragraph(index.body,'Title'..i,t.icon..' '..t.cur,15)
  local function indexRow(name,c)
   local row=frame(index.body,name,if c then 50 else 28,'191d23');row.BackgroundTransparency=1
   local rule=frame(row,'Rule',1,'2a2d32');rule.Position=UDim2.new(0,0,1,-1)
   local im
   if c then im=frame(row,'Portrait',36);im.Position=UDim2.fromOffset(5.6,6);im.Size=UDim2.fromOffset(36,36);corner(im,5);Art.attach(im,c.id)end
   local n=if c then s.cards[c.id]or 0 else 0;local level=if c then G.cardLevel(s,c.id)else 0
   local info=text(row,'Person',if c then c.who..(if c.epithet then '\n'..c.epithet else '')else 'Person',13.6,38)
   local subject=text(row,'Subject',if c then (if c.rarity=='rare'then t.cur..' Logistics'else t.units[c.k])else 'Card for',13.6,38)
   local kind=text(row,'Type',if c then (if c.rarity=='rare'then '🚚 rare'else 'common')else 'Type',13.6,38)
   local ownedText=text(row,'Owned',if not c then 'Owned'elseif n>0 then 'Lv'..level..' ('..n..')'..(if c.rarity=='common'then ' · auto'else '')else '—',13.6,38);ownedText.TextColor3=color(if n>0 then colors.gold else colors.muted)
   local function fit()
    local w=math.max(100,row.AbsoluteSize.X);local small=root.AbsoluteSize.X<=540
    local first=47;local ownedWidth=w*(if small then .19 else .16);local typeWidth=if small then 0 else w*.12
    local rest=w-first-ownedWidth-typeWidth;local personWidth=rest*.5;local subjectWidth=rest-personWidth
    kind.Visible=not small
    local columns={{info,first,personWidth},{subject,first+personWidth,subjectWidth},{kind,first+rest,typeWidth},{ownedText,w-ownedWidth,ownedWidth}}
    local h=if c then 48 else 28
    for _,col in ipairs(columns)do if col[1].Visible then h=math.max(h,textHeight(col[1],col[3]-11,18)+12.2)end end
    row.Size=UDim2.new(1,0,0,h)
    for _,col in ipairs(columns)do col[1].Position=UDim2.fromOffset(col[2]+5.6,6.1);col[1].Size=UDim2.fromOffset(math.max(1,col[3]-11.2),h-12.2)end
   end
   measureListeners[row]=fit;row:GetPropertyChangedSignal('AbsoluteSize'):Connect(fit);fit()
  end
  indexRow('IndexHeader'..i,nil)
  for _,c in ipairs(G.CARDS)do if c.i==i then indexRow('Index_'..c.id,c)end end
 end
 local recent=disclosure(body,'recent','🕘 Recent pulls',prefs.panels.recent==true,true);local pulled={};for n=#(s.pulls or {}),math.max(1,#(s.pulls or {})-11),-1 do table.insert(pulled,s.pulls[n])end
 if #pulled>0 then gridCards(recent.body,'packres',pulled)else paragraph(recent.body,'Empty','No pulls yet this session.')end
end
showAchievements=function()
 if not s then return end
 local body,title=modalShell('achmodal','🏆 Achievements',760,root.AbsoluteSize.Y-24)
 modalBind(function()local n=0;for _,a in ipairs(G.ACHIEVEMENTS)do if (s.ach or {})[a.id]then n+=1 end end;title.Text='🏆 Achievements '..n..'/'..#G.ACHIEVEMENTS..' (x'..string.format('%.2f',G.achMult(s):toNumber())..' all production)'end)
 local achievementGrid=frame(body,'achpanel',0);achievementGrid.BackgroundTransparency=1;achievementGrid.AutomaticSize=Enum.AutomaticSize.Y
 local ag=node('UIGridLayout',achievementGrid,'Grid',{CellSize=UDim2.fromOffset(180,76),CellPadding=UDim2.fromOffset(6,6),SortOrder=Enum.SortOrder.LayoutOrder})
 local function fitAchievements()
  local w=math.max(1,achievementGrid.AbsoluteSize.X);local n=math.max(1,math.floor((w+6)/186));local cw=(w-6*(n-1))/n;local ch=58
  for _,r in ipairs(achievementGrid:GetChildren())do if r:IsA('Frame')then local desc=r:FindFirstChild('Description');if desc then local h=textHeight(desc,cw-20,18);desc.Size=UDim2.new(1,-20,0,h);ch=math.max(ch,31+h+8)end end end
  ag.CellSize=UDim2.fromOffset(cw,ch)
 end
 measureListeners[achievementGrid]=fitAchievements;achievementGrid:GetPropertyChangedSignal('AbsoluteSize'):Connect(fitAchievements);fitAchievements()
 for order,a in ipairs(G.ACHIEVEMENTS)do local row=frame(achievementGrid,'Achievement_'..a.id,76,'191d23');row.LayoutOrder=order;corner(row,8);local edge=stroke(row,'343841');local label=text(row,'Name','',16,26,true);label.Position=UDim2.fromOffset(10,5);label.Size=UDim2.new(1,-20,0,26);local desc=text(row,'Description',a.desc,14,26);desc.Position=UDim2.fromOffset(10,31);desc.Size=UDim2.new(1,-20,0,26)
  modalBind(function()local got=(s.ach or {})[a.id];label.Text=if got then a.name else '🔒 '..(string.match(a.name,'^%S+%s+(.+)$')or a.name);edge.Color=color(if got then colors.gold else '343841');GlyphText.opacity(desc,if got then 0 else .45) end)
 end
 fitAchievements()
end
showSettings=function()
 if not s then return end
 local body=modalShell('setmodal','☰ Settings',760,root.AbsoluteSize.Y-24)
 if offerSupport and menu.Edge.Thickness==1 then
  local busy=false
  button(body,'SupporterPass','Supporter pass · Gold menu border · View price',44,function()
   if busy then return end
   busy=true
   local opened=offerSupport()
   busy=false
   if not opened and menu.Edge.Thickness==1 then notify('Supporter pass','Unavailable right now.') end
  end)
 end
 local legacy=disclosure(body,'legacybox','🌳 Legacy tree',prefs.panels.legacybox==true,true)
 local legacyText=text(legacy.head,'legacytxt','',14,20);legacyText.TextColor3=color(colors.gold)
 modalBind(function()legacyText.Text='Legacy: '..fmt(s.legacy or 0)..' to spend (all-time '..fmt(s.legacyTotal)..' = x'..fmt(G.prestigeMult(s))..' production)'
  local w=math.max(100,legacy.head.AbsoluteSize.X-48);local tw=measure(legacy.head,legacy.head.Text,16,1000).X
  local lw=measure(legacyText,legacyText.Text,14,1000).X;local inline=tw+10+lw<=w
  legacyText.Position=UDim2.fromOffset(if inline then tw+10 else 0,if inline then 0 else 24)
  legacyText.Size=UDim2.new(1,if inline then -tw-10 else 0,0,if inline then 20 else textHeight(legacyText,w,20))
  legacy.head.Size=UDim2.new(1,0,0,if inline then 49.8 else 48+legacyText.Size.Y.Offset);legacy.head.TextYAlignment=if inline then Enum.TextYAlignment.Center else Enum.TextYAlignment.Top
 end)
 local all=button(legacy.body,'treeall','⬆ Buy all affordable Legacy upgrades (cheapest first)',42,function()send('buyAllTree')end)
 modalBind(function()local can=false;for _,n in ipairs(G.TREE)do if G.treeLvl(s,n.id)<n.max and s.legacy:gte(G.treeCost(s,n.id))then can=true end end;enabled(all,can)end)
 for _,n in ipairs(G.TREE)do local b=button(legacy.body,'tr_'..n.id,'',55,function()send('buyTree',{name=n.id})end)
  modalBind(function()local l=G.treeLvl(s,n.id);b.Text=if l>=n.max then '✓ '..n.name..' (max) — '..n.desc else n.name..' L'..l..'/'..(if n.max==math.huge then '∞'else n.max)..': '..n.desc..' — '..fmt(G.treeCost(s,n.id))..' Legacy';enabled(b,l<n.max and s.legacy:gte(G.treeCost(s,n.id)))end)
 end
 local prestigeSection=disclosure(body,'prestigeSection','♾️ Prestige / Singularity',true,false)
 paragraph(prestigeSection.body,'Info','Reset this run for Legacy. All-time Legacy multiplies all production, permanently; spend it in the Legacy tree.')
 local prestige=button(prestigeSection.body,'prestige','',60,function()local gain=G.prestigeGain(s);if gain:gte(1)then showDialog('Singularity',{{label='Cancel'},{label='Reset for +'..fmt(gain)..' Legacy',fn=function()send('prestige',{},function(ok)if ok then changeTab(1)end end)end}},function(b)paragraph(b,'Confirm','Reset this run for +'..fmt(gain)..' Legacy? Keep cards, XP, unlocked tabs and sensors. Restart with one of each generator type you bought. They run automatically and faster.')end)end end)
 modalBind(function()local g=G.prestigeGain(s);enabled(prestige,g:gte(1));prestige.Text=if g:gte(1)then '♾️ Singularity: +'..fmt(g)..' Legacy'else '♾️ Singularity: first Legacy at 10T ⚡ or 10K Intelligence made this run (now '..fmt(s.earned[1])..' ⚡)'end)
 local graphics=disclosure(body,'graphics','🎨 Graphics',prefs.panels.graphics==true,true)
 paragraph(graphics.body,'Info','Turns off decorative motion including floaters and pulses. Defaults to your system’s reduced-motion setting.')
 local fx=button(graphics.body,'fxbtn','',38,function()preference('fxLow',not prefs.fxLow)end);modalBind(function()fx.Text='Reduced effects: '..(if prefs.fxLow then 'ON'else 'OFF');fx.BackgroundColor3=color(if prefs.fxLow then '1f5a35'else '252933')end)
 local stats=disclosure(body,'stats','📊 Stats',prefs.panels.stats==true,true)
 local statsGrid=frame(stats.body,'Stats',0);statsGrid.BackgroundTransparency=1;statsGrid.AutomaticSize=Enum.AutomaticSize.Y
 local statsLayout=node('UIGridLayout',statsGrid,'Grid',{CellSize=UDim2.fromOffset(200,26),CellPadding=UDim2.fromOffset(12.8,3.2),SortOrder=Enum.SortOrder.LayoutOrder})
 local statValues={}
 for i,name in ipairs({'Time this run','⚡ made this run','⚡/s','Units owned','Tabs unlocked','Breakthroughs','Abilities used','Achievements','Singularities','All-time Legacy'})do
  local row=frame(statsGrid,'Stat'..i,26);row.BackgroundTransparency=1;row.LayoutOrder=i
  local label=text(row,'Label',name,15,25);label.Size=UDim2.new(.64,0,0,25);label.TextWrapped=false;label.TextTruncate=Enum.TextTruncate.AtEnd
  local value=text(row,'Value','',15,25,true);value.Position=UDim2.fromScale(.64,0);value.Size=UDim2.new(.36,0,0,25);value.TextXAlignment=Enum.TextXAlignment.Right;value.TextWrapped=false;value.TextTruncate=Enum.TextTruncate.AtEnd;statValues[i]=value
  local line=frame(row,'Line',1,'333333');line.Position=UDim2.new(0,0,1,-1)
 end
 local function fitStats()local w=math.max(1,statsGrid.AbsoluteSize.X);local n=math.max(1,math.floor((w+12.8)/212.8));statsLayout.CellSize=UDim2.fromOffset((w-12.8*(n-1))/n,26)end
 statsGrid:GetPropertyChangedSignal('AbsoluteSize'):Connect(fitStats);fitStats()
 modalBind(function()local owned=G.D(0);local unlocked,achieved=0,0;for i=1,8 do if G.tabUnlocked(s,i)then unlocked+=1 end;for k=1,12 do owned=owned:add(s.units[i][k]:floor())end end;for _,a in ipairs(G.ACHIEVEMENTS)do if (s.ach or {})[a.id]then achieved+=1 end end
  local values={clock(s.clock or 0),fmt(s.earned[1]),fmt(G.energyRate(s)),fmt(owned),unlocked..'/8',s.research,s.abilitiesUsed or 0,achieved..'/'..#G.ACHIEVEMENTS,s.prestiges or 0,fmt(s.legacyTotal)}
  for i,value in ipairs(values)do statValues[i].Text=tostring(value)end
 end)
 local reset=disclosure(body,'reset','🗑️ Reset save',prefs.panels.reset==true,true)
 local wipe=button(reset.body,'resetButton','Wipe save and start over',42,function()showDialog('Wipe save?',{{label='Cancel'},{label='Wipe save and start over',fn=function()send('reset',{confirm='WIPE'},function()changeTab(1)end)end}},function(b)paragraph(b,'Confirm','Wipe save?')end)end);wipe.BackgroundColor3=color('883333')
 local persistence=text(body,'SaveStatus','',12,28);persistence.TextColor3=color(colors.muted);modalBind(function()persistence.Text=gui:GetAttribute('SaveStatus')or ''end)
end
showOffline=function(o)
 showDialog('Welcome back!',{{label='Collect'}},function(body)paragraph(body,'Offline','While you were away ('..clock(o.sec)..') you produced '..fmt(o.gain)..' ⚡.')end)
 modalDismiss=function()send('collectOffline')end
end
showDroneChoice=function()
 showDialog('⚡ Energy drone caught!',{{label='Claim x2 production for 1 min',skipDismiss=true,fn=function()send('droneFree')end}},nil)
 modalDismiss=function()send('droneDismiss')end
end
local drone
drone=button(root,'drone','⚡',54,function()send('droneCatch',{},function(ok)if ok then drone.Visible=false;showDroneChoice()end end)end);drone.Visible=false;drone.Size=UDim2.fromOffset(54,54);drone.ZIndex=80;drone.BackgroundColor3=color('ffb21e');textSize(drone,30);drone.Corner.CornerRadius=UDim.new(1,0)
local droneEnd=0;local droneY=.3
local tutorial=frame(root,'Tutorial',130,'fff8dc');tutorial.Size=UDim2.fromOffset(340,130);tutorial.ZIndex=200;corner(tutorial,10);tutorial.Visible=false
local tutorialText=text(tutorial,'Text','',15,88);tutorialText.Position=UDim2.fromOffset(12,8);tutorialText.Size=UDim2.new(1,-24,0,84);tutorialText.TextColor3=color('222222');tutorialText.ZIndex=201;tutorialText.TextYAlignment=Enum.TextYAlignment.Top;tutorialText.RichText=true;textSize(tutorialText,15.2);tutorialText:SetAttribute('CssLineHeight',19/15.2);tutorialText.LineHeight=1
local skip=button(tutorial,'Skip','Skip tutorial',28,function()preference('__skip',true);tutorial.Visible=false end);skip.Position=UDim2.new(1,-132,1,-36);skip.Size=UDim2.fromOffset(90,26);textSize(skip,13.6);skip.Edge:Destroy();skip.Corner.CornerRadius=UDim.new(0,4);skip.ZIndex=201;skip.TextColor3=color('333333');skip.BackgroundColor3=color('cccccc')
local tutorialArrow=frame(tutorial,'Arrow',16,'fff8dc');tutorialArrow.Size=UDim2.fromOffset(16,16);tutorialArrow.Rotation=45;tutorialArrow.ZIndex=200
-- CSS outlines are clipped by the target's overflow ancestors. Keep the overlay
-- non-interactive, and intersect those native clips on every target update.
local tutorialClip=frame(root,'TutorialClip',0);tutorialClip.BackgroundTransparency=1;tutorialClip.ClipsDescendants=true;tutorialClip.ZIndex=199;tutorialClip.Active=false
local tutorialHighlight=frame(tutorialClip,'TutorialHighlight',0);tutorialHighlight.BackgroundTransparency=1;tutorialHighlight.ZIndex=199;corner(tutorialHighlight,12);stroke(tutorialHighlight,'fff8dc',3);tutorialHighlight.Edge.BorderStrokePosition=Enum.BorderStrokePosition.Center;tutorialHighlight.Visible=false;tutorialHighlight:SetAttribute('OutlineOffset',3)
local tutorialId=nil
local ack=button(tutorial,'GotIt','Got it',28,function()if tutorialId then prefs.tutorial[tutorialId]=true;send('preference',{name=tutorialId,value=true})end end);ack.Position=UDim2.fromOffset(12,94);ack.Size=UDim2.fromOffset(85,28);ack.ZIndex=201
local function tutorialUpdate()
 tutorialHighlight.Visible=false;tutorialClip.ZIndex=if modal then 99 else 199;tutorialHighlight.ZIndex=tutorialClip.ZIndex
 if not s or prefs.tutorial.__skip then tutorial.Visible=false;return end
 local any=next(s.cards)~=nil;local firstClaim=nil
 for k,r in ipairs(rows)do if r.frame.Visible and G.pendingXP(s,tab,k)>0 then firstClaim=r.orb;break end end
 local steps={
  {id='buy',tab=1,target=rows[1].buy,when=s.units[1][1]:lt(1),done=s.units[1][1]:gte(1),copy='🔥 Welcome! Everything runs on ⚡ Energy. <b>Buy your first Campfire.</b>'},
  {id='tap',tab=1,target=rows[1].cycle,when=s.units[1][1]:gte(1)and not G.isAuto(s,1,1),done=s.earned[1]:gte(3)or G.isAuto(s,1,1),copy='👆 Units only work when you tap them, until you own their card. <b>Tap the bar</b> to run one cycle and make ⚡.'},
  {id='tier',target=firstClaim,when=G.totalPending(s)>0,done=(s.xp or 0)>0 or (s.pullsTotal or 0)>0,copy='⭐ The ring around a unit fills as you own more (25, 50, 100…). <b>Gold ring = a new tier: tap the orb to claim XP.</b>'},
  {id='pull',target=cardButton,when=G.readyPulls(s)>0,done=(s.pullsTotal or 0)>0,copy='🃏 Enough XP for a card pull! <b>Click here to open 3 cards.</b>'},
  {id='cards',target=cardButton,when=any,ack=true,copy='⚙️ Each card is a person tied to one unit. <b>1 copy = that unit runs on its own.</b> More copies level it up: every level doubles its speed. Click 🃏 any time to see every card and who it belongs to.'},
  {id='tab',target=tabsUI[math.max(1,G.nextTab(s))].button,when=G.nextTab(s)>1 and G.nextTab(s)<8 and G.canUnlock(s,G.nextTab(s)),done=s.tabSeen[2],copy='🔓 You can afford a new resource! <b>Click the glowing tab</b> to unlock it (it comes with a card).'},
  {id='chain',target=tabsUI[3].button,when=s.tabSeen[3],ack=true,copy='⛓️ Resources chain: each Ore eats 2 Dirt, each Silicon eats 2 Ore, and so on. Keep the tab below stocked or output gets capped. Rare 🚚 logistics cards cut that cost.'},
  {id='eup',tab=2,target=powers:FindFirstChild('eup1'),when=s.tabSeen[2]and s.cur[2]:gte(G.eupCost(s,2)),done=s.eup[2]>0,copy='🔌 Spend a resource on an <b>Energy upgrade</b>: ⚡ x2. Each one costs a lot more than the last.'},
  {id='ceiling',target=energyRate,when=G.capped(s),ack=true,copy='After a certain point, growth may start to feel slower. That is a good chance to prestige!'},
  {id='prestige',target=menu,when=G.prestigeGain(s):gte(1),ack=true,copy='♾️ Singularity (in ☰) resets this run for Legacy, a permanent production boost. Your cards and XP stay. Each run gets further.'},
 }
 local chosen=nil
 for _,step in ipairs(steps)do if step.done and not prefs.tutorial[step.id]then prefs.tutorial[step.id]=true;send('preference',{name=step.id,value=true})end end
 for _,step in ipairs(steps)do if not prefs.tutorial[step.id]and step.when then chosen=step;break end end
 if not chosen or (chosen.tab and chosen.tab~=tab)or not chosen.target then tutorial.Visible=false;return end
 local p=chosen.target.AbsolutePosition-root.AbsolutePosition;local size=chosen.target.AbsoluteSize;local w=math.min(340,root.AbsoluteSize.X-20)
 local cx,cy,cw,ch=0,0,root.AbsoluteSize.X,root.AbsoluteSize.Y
 local ancestor=chosen.target.Parent
 while ancestor and ancestor~=root do
  if ancestor:IsA('GuiObject')and ancestor.ClipsDescendants then
   local ap=ancestor.AbsolutePosition-root.AbsolutePosition;local az=ancestor.AbsoluteSize
   local right,bottom=math.min(cx+cw,ap.X+az.X),math.min(cy+ch,ap.Y+az.Y)
   cx,cy=math.max(cx,ap.X),math.max(cy,ap.Y);cw,ch=math.max(0,right-cx),math.max(0,bottom-cy)
  end
  ancestor=ancestor.Parent
 end
 if cw<=0 or ch<=0 or p.Y+size.Y<=cy or p.Y>=cy+ch or p.X+size.X<=cx or p.X>=cx+cw then tutorial.Visible=false;return end
 tutorialClip.Position=UDim2.fromOffset(cx,cy);tutorialClip.Size=UDim2.fromOffset(cw,ch)
 tutorialId=chosen.id;tutorialText.Text=chosen.copy;ack.Visible=chosen.ack==true;skip.Selectable=true;ack.Selectable=ack.Visible
 local th=textHeight(tutorialText,w-25.6,38);local h=math.floor(19.2+th+6.4+26+.5)
 tutorial.Size=UDim2.fromOffset(w,h);tutorialText.Position=UDim2.fromOffset(13,10);tutorialText.Size=UDim2.fromOffset(w-25.6,th)
 local actionY=math.floor(9.6+th+6.4+.5)
 skip.Position=UDim2.new(1,-102.8,0,actionY);ack.Position=UDim2.new(1,-194,0,actionY)
 local x=math.clamp(p.X+size.X/2-w/2,10,math.max(10,root.AbsoluteSize.X-w-10));local below=p.Y<root.AbsoluteSize.Y*.55
 local y=if below then p.Y+size.Y+14 else p.Y-h-14
 tutorial.Position=UDim2.fromOffset(x,math.clamp(y,8,math.max(8,root.AbsoluteSize.Y-h-8)));tutorial.Visible=true
 tutorialArrow.Position=UDim2.new(0,math.clamp(p.X+size.X/2-x-8,12,w-24),if below then 0 else 1,-8)
 tutorialHighlight.Position=UDim2.fromOffset(p.X-cx-4.5,p.Y-cy-4.5);tutorialHighlight.Size=UDim2.fromOffset(size.X+9,size.Y+9);tutorialHighlight.Visible=true
end
changeTab=function(i)
 if not s or not G.tabUnlocked(s,i)then return end
 tab=i;pane.CanvasPosition=Vector2.zero;content.Name='pane'..(i-1);eraSmall.Text='FROM DIRT TO AI / ERA '..string.format('%02d',i);eraTitle.Text=V.chapters[i][1];eraDesc.Text=V.chapters[i][2];eraSmall.TextColor3=color(V.themes[i][2]);for n,label in ipairs(captionGlyphs)do label.TextColor3=eraSmall.TextColor3;if n>#captionGlyphs-2 then label.Text=string.sub(string.format('%02d',i),n-(#captionGlyphs-2),n-(#captionGlyphs-2))end end;era.Edge.Color=color(mix(V.themes[i][1],'23272a',.32));eraOutline.Edge.Color=era.Edge.Color
 eraArt:Destroy();eraArt=Art.attach(eraImage,'era_'..G.TABS[i].id)
 for k,r in ipairs(rows)do
  r.frame.Name='c'..(i-1)..'_'..(k-1);r.orb.Name='r'..(i-1)..'_'..(k-1);r.buy.Name='b'..(i-1)..'_'..(k-1);r.cycle.Name='cy'..(i-1)..'_'..(k-1)
  for _,child in ipairs(r.icon:GetChildren())do child:Destroy()end;Art.attach(r.icon,'icon_'..(i-1)..'_'..(k-1));r.fx=nil;r.edge.Color=color(mix(V.themes[i][1],'34373a',.26));r.orb.Center.Surface.Color=ColorSequence.new(color(mix(V.themes[i][1],'2a2f3a',.38)),color('0b0d12'));r.fill.BackgroundColor3=color('ffffff');r.fill.Gradient.Color=ColorSequence.new(color(V.themes[i][3]),color(V.themes[i][2]));r.count.Edge.Color=color(V.themes[i][1]);r.count.TextColor3=color(V.themes[i][2])
 end
 if not prefs.fxLow then content.Position=UDim2.new(.5,0,0,10);TweenService:Create(content,TweenInfo.new(.32,Enum.EasingStyle.Quad),{Position=UDim2.fromScale(.5,0)}):Play()end
 rebuildFooter();if render then render()end;if layout then layout()end
end
layout=function()
 local width,height=root.AbsoluteSize.X,root.AbsoluteSize.Y;if width<1 or height<1 then return end;local mobile=width<=820;local small=width<=540
 local rightHeight=if small then 35.5 else 36.8
 local claimWidth=if claim.Visible then 144 else 0
 local rightWidth=(if small then 173.5 else 191.8)+claimWidth+(if s and G.readyPulls(s)>0 then 60 else 0)
 local extraHeader=mobile and width-25.6-rightWidth-8<120
 local hh=if extraHeader then 182.5 elseif mobile then 138.5 else 83.1;header.Size=UDim2.new(1,0,0,hh)
 local tabWidth
 if mobile then
  energy.Position=UDim2.fromOffset(12.8,6.4);energy.Size=UDim2.new(1,if extraHeader then -25.6 else -rightWidth-33.6,0,47.4)
  right.Position=UDim2.new(1,-rightWidth-12.8,0,if extraHeader then 61.8 elseif small then 12.35 else 11.7);right.Size=UDim2.fromOffset(rightWidth,rightHeight)
  tabs.Position=UDim2.fromOffset(12.8,if extraHeader then 105.8 else 61.8);tabs.Size=UDim2.new(1,-25.6,0,69.3);tabWidth=68
 else
  energy.Position=UDim2.fromOffset(12.8,17.4);energy.Size=UDim2.fromOffset(230.5,47.4)
  right.Position=UDim2.new(1,-rightWidth-12.8,0,22.7);right.Size=UDim2.fromOffset(rightWidth,rightHeight)
  tabs.Position=UDim2.fromOffset(251.3,6.4);tabs.Size=UDim2.new(1,-rightWidth-272.1,0,69.3);tabWidth=math.max(74,(width-rightWidth-272.1-28)/8)
 end
 local ew=energy.Size.X.Scale*width+energy.Size.X.Offset
 local available=math.max(0,ew-56.4)
 local rateWidth=math.min(math.ceil(measure(energyRate,energyRate.Text,12.8,1000).X),math.floor(available*.45))
 local amountWidth=math.min(math.ceil(math.max(if mobile then 0 else 140.54,measure(energyAmount,energyAmount.Text,19.52,1000).X)),math.max(0,math.floor(available-rateWidth-7.2)))
 textSize(energyAmount,19.52);energyAmount.Position=UDim2.new(0,45.4,.5,-12.5);energyAmount.Size=UDim2.fromOffset(amountWidth,25)
 textSize(energyRate,12.8);energyRate.Position=UDim2.new(0,45.4+amountWidth+7.2,.5,-8);energyRate.Size=UDim2.fromOffset(rateWidth,16)
 claim.Position=UDim2.fromOffset(0,0);claim.Size=UDim2.fromOffset(138,36.8)
 local cardWidth=(if small then 70.3 else 75.1)+(if s and G.readyPulls(s)>0 then 60 else 0);local trophyWidth=if small then 65.2 else 70;local gap=if small then 2.88 else 4.8
 cardButton.Position=UDim2.fromOffset(claimWidth,0);cardButton.Size=UDim2.fromOffset(cardWidth,rightHeight)
 trophy.Position=UDim2.fromOffset(claimWidth+cardWidth+gap,0);trophy.Size=UDim2.fromOffset(trophyWidth,rightHeight);textSize(trophy,13)
 menu.Position=UDim2.fromOffset(claimWidth+cardWidth+trophyWidth+2*gap,0);menu.Size=UDim2.fromOffset(if small then 32.3 else 37.1,rightHeight)
 for _,t in ipairs(tabsUI)do t.button.Size=UDim2.fromOffset(tabWidth,69.3)end
 droneBuff.Position=UDim2.fromOffset(0,hh);droneBuff.Visible=s~=nil and G.droneLeft(s)>0
 local buff=if droneBuff.Visible then 24 else 0
 local footerPad=if mobile then 8 else 12.8;local fw=width-footerPad*2;footerContent.Position=UDim2.fromOffset(footerPad,if mobile then 6 else 7)
 local abilityVisible=G.tabUnlocked(s or G.newState(),3)or G.tabUnlocked(s or G.newState(),6)
 local gap=if mobile then 4.8 else 12.8
 local abilityRow=abilities:FindFirstChild('abilities');local powerText=abilities:FindFirstChild('powertxt')
 local natural=0
 if abilityVisible then
  for _,b in ipairs(abilityRow:GetChildren())do if b:IsA('TextButton')and b.Visible then
   textSize(b,if mobile then 12.48 else 13.6)
   local tw=0;for line in string.gmatch(b.Text,'[^\n]+')do tw=math.max(tw,measure(b,line,cssSize(b),2000).X)end
   b:SetAttribute('NaturalWidth',tw+(if mobile then 16.4 else 24.4));natural+=b:GetAttribute('NaturalWidth')+5.6
  end end
  natural=math.max(0,natural-5.6)
 end
 local powerTextWidth=if powerText and powerText.Visible then measure(powerText,powerText.Text,17,2000).X else 0
 local abilityNatural=natural+(if powerTextWidth>0 then powerTextWidth+5.6 else 0)
 local inlineAbility=abilityVisible and fw>=520+gap+abilityNatural
 local modesInline=not abilityVisible and fw>=520+167+gap
 local powerWidth=if inlineAbility then fw-gap-abilityNatural elseif modesInline then fw-gap-167 else fw
 powers.Position=UDim2.fromOffset(0,0);powers.Size=UDim2.fromOffset(powerWidth,0)
 local y,x,lineHeight=0,0,0
 local children={};for _,child in ipairs(powers:GetChildren())do if child:IsA('GuiObject')and child.Visible then table.insert(children,child)end end
 local buttons=0;for _,child in ipairs(children)do if child:IsA('TextButton')then buttons+=1 end end
 for _,child in ipairs(children)do
  local isButton=child:IsA('TextButton')
  local columns=if not mobile or small then math.max(1,math.min(buttons,math.floor((powerWidth+5.6)/(if small then 135.6 else 245.6))))else 1
  local cw=if isButton then (powerWidth-5.6*(columns-1))/columns else powerWidth
  if isButton then textSize(child,13.33) end
  local sensorHeight=0
  if child.Name=='sensors'then
   local sx,sy=0,0
   for _,b in ipairs(child:GetChildren())do if b:IsA('TextButton')and b.Visible then
    local bw=math.min(cw,measure(b,b.Text,12.8,2000).X+18);textSize(b,12.8)
    if sx+bw>cw then sx=0;sy+=32.8 end
    b.Position=UDim2.fromOffset(sx,sy);b.Size=UDim2.fromOffset(bw,28);sx+=bw+4.8;sensorHeight=sy+28
   end end
  end
  local ch=if child.Name=='sensors'then sensorHeight elseif isButton then textHeight(child,cw-18,17)+32.8 else math.max(22,textHeight(child,cw,22))+6.4
  if x+cw>powerWidth+1 then y+=lineHeight+5.6;x=0;lineHeight=0 end
  child.AutomaticSize=Enum.AutomaticSize.None;child.Position=UDim2.fromOffset(x,y+(if isButton or child.Name=='sensors' then 0 else 3.2));child.Size=UDim2.fromOffset(cw,ch-(if isButton or child.Name=='sensors' then 0 else 6.4));x+=cw+5.6;lineHeight=math.max(lineHeight,ch)
 end
 local powerHeight=if #children>0 then y+lineHeight else 0;powers.Size=UDim2.fromOffset(powerWidth,powerHeight)
 local aw=if inlineAbility then abilityNatural else math.min(fw,abilityNatural)
 local abilityHeight=0;abilities.Visible=abilityVisible
 if abilityVisible then
  local textInline=powerTextWidth>0 and powerTextWidth+5.6+natural<=aw
  local rowWidth=if textInline then aw-powerTextWidth-5.6 else aw
  local ry,rx,rh=0,0,0
  for _,b in ipairs(abilityRow:GetChildren())do if b:IsA('TextButton')and b.Visible then
   local bw=math.min(rowWidth,b:GetAttribute('NaturalWidth'));local bh=if mobile then 43.6 else 50.8
   if rx+bw>rowWidth+1 then ry+=rh+5.6;rx=0;rh=0 end
   b.Position=UDim2.fromOffset(rx,ry);b.Size=UDim2.fromOffset(bw,bh);rx+=bw+5.6;rh=math.max(rh,bh)
  end end
  local rowHeight=ry+rh;local rowY=if powerTextWidth>0 and not textInline then 28.6 else 0
  abilityRow.Position=UDim2.fromOffset(if textInline then powerTextWidth+5.6 else 0,rowY);abilityRow.Size=UDim2.fromOffset(rowWidth,rowHeight)
  powerText.AutomaticSize=Enum.AutomaticSize.None;textSize(powerText,17);powerText.Size=UDim2.fromOffset(math.min(aw,powerTextWidth),23);powerText.Position=UDim2.fromOffset(0,if textInline then math.max(0,(rowHeight-23)/2)else 0)
  abilityHeight=rowY+rowHeight
 end
 local ay=if inlineAbility then math.max(0,(powerHeight-abilityHeight)/2)else powerHeight+(if powerHeight>0 then gap else 0)
 abilities.Position=UDim2.fromOffset(if inlineAbility then powerWidth+gap else 0,ay);abilities.Size=UDim2.fromOffset(aw,abilityHeight)
 local totalHeight
 if modesInline then modes.Position=UDim2.fromOffset(fw-167,math.max(0,(powerHeight-35.2)/2));totalHeight=math.max(powerHeight,35.2)
 else
  local bottom=if inlineAbility then math.max(powerHeight,abilityHeight)elseif abilityVisible then ay+abilityHeight else powerHeight
  modes.Position=UDim2.fromOffset(0,bottom+gap);totalHeight=bottom+gap+35.2
 end
 footerContent.Size=UDim2.new(1,-footerPad*2,0,totalHeight)
 local fh=math.clamp(totalHeight+(if mobile then 10.6 else 13.8),49,if small then height*.24+10.6 elseif mobile then height*.40+10.6 else math.min(280,height*.35))
 footer.AnchorPoint=Vector2.new(0,1);footer.Position=UDim2.fromScale(0,1);footer.Size=UDim2.new(1,0,0,fh)
 pane.Position=UDim2.fromOffset(0,hh+buff+12.8);pane.Size=UDim2.new(1,0,1,-hh-buff-fh-12.8)
 content.Size=UDim2.new(1,-32,0,0)
 era.Size=UDim2.new(1,0,0,if small then 126 else 148)
 -- CSS backgrounds use the padding box, excluding the 1px border on each side.
 local artWidth=if small then 155*768/320 else math.min(820,math.min(width-32,1100)-2);local artHeight=if small then 155 else artWidth*320/768
 eraImage.AnchorPoint=Vector2.new(1,0);eraImage.Size=UDim2.fromOffset(artWidth,artHeight);eraImage.Position=UDim2.new(1,-1,0,1+((if small then 126 else 148)-2-artHeight)*.53)
 local titleSize=math.clamp(width*.03,23.2,39.2);local titleHeight=titleSize*1.1
 local descHeight=if small then 36 else 22;local descWidth=if small then 145 else math.min(650,width-82)
 local titleMargin=titleSize*.17;local descMargin=if small then 3.6 else 4.25
 -- Inline small sits on the parent's 22px line box. Adjacent block margins
 -- collapse to their maximum in CSS; adding both moved the heading ~4px up.
 local between=math.max(titleMargin,descMargin)
 local blockHeight=22+titleMargin+titleHeight+between+descHeight
 local blockY=((if small then 126 else 148)-blockHeight)/2;local blockX=if small then 13 else 25
 eraSmall.Position=UDim2.fromOffset(blockX,blockY+3);eraSmall.Size=UDim2.new(1,-2*blockX,0,18);textSize(eraSmall,14)
 textSize(eraTitle,titleSize);eraTitle.Position=UDim2.fromOffset(blockX,blockY+22+titleMargin);eraTitle.Size=UDim2.new(1,-2*blockX,0,titleHeight)
 eraDesc.Position=UDim2.fromOffset(blockX,blockY+22+titleMargin+titleHeight+between);eraDesc.Size=UDim2.fromOffset(descWidth,descHeight);textSize(eraDesc,if small then 14.4 else 17)
 afterMilestones.Visible=tab==1;afterEra.Size=UDim2.new(1,0,0,if tab==1 then 17 else 6.8);afterIntro.Size=UDim2.new(1,0,0,if tab==1 then 17 else 6.8)
 energyMult.AutomaticSize=Enum.AutomaticSize.None;energyMult.Size=UDim2.new(1,0,0,textHeight(energyMult,math.min(1100,width-32),22))
 for _,r in ipairs(rows)do
  local rowHeight=if mobile then 111.4 else 115;local orbSize=if mobile then 58 else 70
  r.frame.Size=UDim2.new(1,0,0,rowHeight);r.orb.Size=UDim2.fromOffset(orbSize,orbSize);r.orb.Position=UDim2.fromOffset(if mobile then 10.6 else 11.4,(rowHeight-orbSize)/2)
  r.orb.Center.Size=UDim2.fromOffset(orbSize-8,orbSize-8)
  r.icon.Size=UDim2.fromScale(.62,.62);r.icon.AnchorPoint=Vector2.new(.5,.5);r.icon.Position=UDim2.fromScale(.5,.5)

  local badgeWidth=math.max(23,measure(r.count,r.count.Text,12,1000).X+16)
  r.count.Size=UDim2.fromOffset(badgeWidth,17)
  local midX=if mobile then 78.1875 else 95.8;local midY=if mobile then 9 else 9.8
  r.mid.Position=UDim2.fromOffset(midX,midY);r.mid.Size=UDim2.new(1,-midX-(if mobile then 10.6 else 15.4),1,-2*midY)
  r.name.Size=UDim2.new(.5,0,0,if mobile then 17 else 20);textSize(r.name,if mobile then 13.76 else 15.68)
  r.detail.Position=UDim2.new(.5,0,0,if mobile then 2 else 4);r.detail.Size=UDim2.new(.5,0,0,16);r.detail.TextXAlignment=Enum.TextXAlignment.Right;textSize(r.detail,12.8)
  r.cycle.Position=UDim2.fromOffset(0,if mobile then 22 else 24);r.cycle.Size=UDim2.new(1,0,0,26);r.cycleText.Size=UDim2.fromScale(1,1)
  local multWidth=if r.mult.Text==''then 0 else measure(r.mult,r.mult.Text,12,1000).X
  r.buy.Position=UDim2.fromOffset(0,if mobile then 52 else 54);r.buy.Size=UDim2.new(1,-6.4-multWidth,0,41.4);textSize(r.buy,15.2)
  r.mult.Visible=multWidth>0;r.mult.Size=UDim2.fromOffset(multWidth,41.4);r.mult.Position=UDim2.new(1,-multWidth,0,if mobile then 52 else 54)
 end
 if modal then local p=modal:FindFirstChild('Dialog');if p then local limit=p:FindFirstChild('Limit');p.Size=UDim2.new(.94,0,0,math.min(p:GetAttribute('DesiredHeight')or limit.MaxSize.Y,limit.MaxSize.Y,height-24))end end
end
render=function()
 if not s then return end
 gui:SetAttribute('ArtMode',Art.mode);gui:SetAttribute('GlyphMode',GlyphText.mode)
 if not G.tabUnlocked(s,tab)then changeTab(1);return end
 energySelection.Visible=tab==1;headerRule.BackgroundColor3=color(V.themes[tab][1]);footerRule.BackgroundColor3=headerRule.BackgroundColor3
 energyAmount.Text=fmt(s.cur[1]);energyRate.Text='+'..fmt(G.energyRate(s))..'/s'
 for i,t in ipairs(tabsUI)do
  local unlocked=G.tabUnlocked(s,i);local nextTab=G.nextTab(s)==i;local can=G.canUnlock(s,i)
  t.art.Visible=unlocked;t.icon.Visible=not unlocked;t.icon.Text='🔒';t.name.Text=if unlocked or nextTab then V.tabName(i)else '???'
  textSize(t.amount,if unlocked then 13.76 else 9.92)
  if t.amount:GetAttribute('OwnedStyle')~=unlocked then t.amount:SetAttribute('OwnedStyle',unlocked);font(t.amount,Enum.Font.TitilliumWeb,if unlocked then Enum.FontWeight.Bold else Enum.FontWeight.Regular)end
  textSize(t.name,12.8)
  t.amount.Text=if unlocked then fmt(s.cur[i])elseif nextTab then (if i==8 then '🔬 Space Travel'else '🃏 '..fmt(G.unlockCost(s,i))..' ⚡')else 'Locked'
  t.button.BackgroundColor3=color('ffffff');t.button.Surface.Color=ColorSequence.new(color(if tab==i then mix(V.themes[i][1],'15171c',.48)else '1c1f27'),color(if tab==i then mix(V.themes[i][3],'0b0c10',.70)else '111318'));t.button.Surface.Enabled=unlocked;t.button.BackgroundColor3=color(if unlocked then 'ffffff'else '0e0f13');t.button.BackgroundTransparency=if unlocked then 0 else .4;t.button.Edge.Transparency=if unlocked then 0 else .94;GlyphText.opacity(t.name,if unlocked then .08 else .448);GlyphText.opacity(t.amount,if unlocked then 0 else .4);GlyphText.opacity(t.icon,if unlocked then 0 else .4);t.button.Edge.Color=color(if can then colors.gold elseif tab==i then V.themes[i][1]else '343841');t.amount.TextColor3=color(if not unlocked then '777777'elseif tab==i then 'ffffff'else V.themes[i][2]);t.name.TextColor3=color(if not unlocked then '777777'else 'ffffff')
 end
 local pending=G.totalPending(s);claim.Visible=pending>0;claim.Text='⭐ Claim '..pending..' XP';claim.BackgroundColor3=color(colors.gold);claim.TextColor3=color('1a1205')
 local pulls=G.readyPulls(s);cardLabel.Text=if pulls>0 then pulls..' card'..(if pulls>1 then 's'else '')..' ready!'else math.floor(s.xp or 0)..'/'..G.pullCost(s)..' XP';cardXP.Size=UDim2.fromScale(if pulls>0 then 1 else math.min(1,(s.xp or 0)/G.pullCost(s)),1);cardXP.BackgroundColor3=color(if pulls>0 then colors.gold else '7a4dd8');cardButton.BackgroundColor3=color('1b1e25');cardLabel.TextColor3=color(if pulls>0 then '1a1205'else colors.text)
 local achieved=0;for _,a in ipairs(G.ACHIEVEMENTS)do if(s.ach or {})[a.id]then achieved+=1 end end;trophyLabel.Text=achieved..'/'..#G.ACHIEVEMENTS;tooltip(trophy,function()return 'Achievements '..achieved..'/'..#G.ACHIEVEMENTS end)
 droneBuff.Text=if G.droneLeft(s)>0 then '🛸 Drone x'..s.droneMult..' production · '..clock(G.droneLeft(s))else ''
 intro.Visible=tab~=1;energyMult.Visible=tab==1;milestones.frame.Visible=tab==1;history.frame.Visible=tab==7
 if tab==1 then
  local p=G.energyParts(s);local parts={};if p.milestones:gt(1)then table.insert(parts,'🏁 Milestones x'..fmt(p.milestones))end;if p.upgrades:gt(1)then table.insert(parts,'🔌 Energy upgrades x'..fmt(p.upgrades))end;if p.research:gt(1)then table.insert(parts,'🔬 Research x'..fmt(p.research))end;if p.surge:gt(1)then table.insert(parts,'⚡ Surge x5')end
  energyMult.Text='⚡ production multiplier: x'..fmt(G.energyMult(s))..(if #parts>0 then ' = '..table.concat(parts,' · ')else '')..(if G.costMult(s):lt(1)then ' · all costs x'..string.format('%.2f',G.costMult(s):toNumber())else '')
 else local src=G.chainSrc(tab);intro.Text=G.TABS[tab].cur..': '..fmt(s.cur[tab])..' (+'..fmt(G.resRate(s,tab))..'/s)'..(if src>=1 then ' · each uses 2 '..G.TABS[src].cur..(if G.isStarved(s,tab)then ' — ⚠️ short on '..G.TABS[src].cur..', output capped'else '')else '')end
 local msGot=0
 for n,m in ipairs(G.MILESTONES)do local ok=G.msReached(s,m);if ok then msGot+=1 end;if milestones.body.Visible then local visible=G.tabUnlocked(s,m.i);local v=milestoneItems[n];v.text.Text=(if ok then '✓'elseif visible then G.TABS[m.i].icon else '🔒')..' '..(if visible then m.name..': '..m.desc..'\n'..fmt(s.earned[m.i]:min(m.at))..' / '..fmt(m.at)..' '..G.TABS[m.i].cur..' made this run'else '???: Locked\n🔒 Locked');v.fill.Size=UDim2.fromScale(if ok then 1 else math.min(1,s.earned[m.i]:add(1):log10()/math.log10(m.at)),1)end end
 milestones.title('🏁 Milestone bonuses '..msGot..'/'..#G.MILESTONES)
 local mine=G.breakthroughsFor(s,tab);breakthroughs.frame.Visible=#mine>0;breakthroughs.title('⚡ '..#mine..' breakthrough'..(if #mine>1 then 's'else '')..' boosting this tab')
 if breakthroughs.body.Visible then local lines={};for n=#mine,math.max(1,#mine-7),-1 do table.insert(lines,'#'..mine[n].n..': '..mine[n].text)end;btText.Text=table.concat(lines,'\n')end
 history.title('📜 Breakthrough history ('..#(s.history or {})..')');if history.body.Visible then historyText.Text=table.concat(s.history or {},'\n')end
 for k,r in ipairs(rows)do
  local v=V.row(s,tab,k,mode);r.frame.Visible=v.visible;if not v.visible then continue end
  r.name.Text=v.name;r.count.Text=v.count;r.detail.Text=v.detail;r.cycle.Visible=v.open;r.mult.Visible=v.open and root.AbsoluteSize.X>540;r.cycleText.Text=v.cycleText;r.mult.Text=v.mult;r.fill.Size=UDim2.fromScale(v.progress,1)
  r.cycle.Edge.Color=color(if v.idle then colors.gold else '343841');r.cycleText.TextColor3=color(if v.idle then 'fff1b0'else colors.text)
  r.buy.Text=v.buy;enabled(r.buy,v.afford);if v.afford then r.buy.BackgroundColor3=color(mix(V.themes[tab][3],'171b20',.6))end;r.buy.Edge.Color=color(if v.afford then V.themes[tab][2]else 'ffffff');r.buy.Edge.Transparency=if v.afford then .45 else .94;r.buyFill.Size=UDim2.new(v.buyProgress,-2*v.buyProgress,0,4);r.buyFill.Gradient.Color=ColorSequence.new(color(V.themes[tab][3]),color(V.themes[tab][1]))
  r.claimPulse.Visible=v.pending>0 and not prefs.fxLow
  r.orb.BackgroundColor3=color(if v.pending>0 then colors.gold else '353840')
  for j,half in ipairs(r.ring) do
   local f=math.clamp(v.ring*2-(j-1),0,1)
   half.disk.Visible=v.pending==0 and f>0
   half.disk.BackgroundColor3=color(V.themes[tab][2]);half.mask.Enabled=f<1
   half.mask.Rotation=((j-1+f)*180)%360
  end
  local running=not v.idle and s.units[tab][k]:gt(0);local fx=r.fx
  if fx then
   if v.tier>fx.tier then pulse(r.frame)end
   if running and v.cycle>=.5 and v.progress+.25<fx.progress then floater(r.frame,'+'..v.per)
   elseif running and v.cycle<.5 and os.clock()-fx.at>1.4 then fx.at=os.clock();floater(r.frame,'+'..fmt(G.ratePerSec(s,tab,k))..'/s')
   elseif fx.running and not running and s.units[tab][k]:gt(0)then floater(r.frame,'+'..v.per)end
  else fx={at=os.clock()}end
  fx.tier=v.tier;fx.progress=v.progress;fx.running=running;r.fx=fx;r.visual=v
 end
 for m,b in pairs(modeButtons)do b.BackgroundColor3=color('0a0b0f');b.TextColor3=color(if mode==m then 'ffffff'else '9aa0ab');b.ModeSurface.Visible=mode==m;b.ModeSurface.Surface.Color=ColorSequence.new(color(mix(V.themes[tab][1],'000000',.70)),color(mix(V.themes[tab][1],'000000',.35)))end
 for _,f in ipairs(viewBindings)do f()end
 for _,f in ipairs(modalBindings)do f()end
 layout();tutorialUpdate()
end
local seenToasts,seenPulls=0,0;local offlineShown=false
update.OnClientEvent:Connect(function(packet)
 packet=Packet.read(packet,revision);if not packet then return end
 if packet.rejected and type(packet.reply)=='table' then local reply=packet.reply;if reply.id then callbacks[reply.id]=nil end;notify('Action unavailable',reply.error or 'Please try again');return end
 if packet.fatal then notify('Save unavailable',packet.fatal,10);return end
 if packet.v~=1 or type(packet.revision)~='number'or packet.revision<revision or type(packet.state)~='table'then return end
 revision=packet.revision;s=G.load(packet.state);s.pulls=packet.pulls or {};s.starved=packet.starved or {};packetAt=os.clock();prefs=packet.prefs or prefs;if prefs.fxLow==nil then prefs.fxLow=systemReduced end;mode=prefs.mode or mode;loadingLabel.Visible=false
 gui:SetAttribute('SaveStatus',packet.saveStatus or '');gui:SetAttribute('StateRevision',revision);gui:SetAttribute('Ready',true)
 if not ready then ready=true;milestones.body.Visible=prefs.panels.msbox==true;history.body.Visible=prefs.panels.logbox==true;changeTab(1)end
 if type(packet.droneLeft)=='number' and packet.droneLeft>0 and packet.droneLeft<=15 then if droneEnd<=os.clock()then droneY=.12+math.random()*.5 end;droneEnd=os.clock()+packet.droneLeft else droneEnd=0 end
 local a=packet.toasts or {};if #a<seenToasts then seenToasts=0 end
 for n=seenToasts+1,#a do for _,ach in ipairs(G.ACHIEVEMENTS)do if ach.id==a[n]then notify('🏆 Achievement unlocked',ach.name..'\n'..ach.desc..' · +2% all production',5)end end end;seenToasts=#a
 local p=packet.pulls or {};if #p<seenPulls then seenPulls=#p end
 for n=math.max(seenPulls+1,#p-4),#p do local c=G.CARD[p[n].id];if c then notify('🃏 '..c.who,(if c.rarity=='rare'then G.TABS[c.i].cur..' Logistics'else G.TABS[c.i].units[c.k])..' · Lv'..p[n].level..(if p[n].up then (if p[n].level==1 and c.rarity=='common'then ' — now auto!'else ' ⬆')else ''),4,c.id)end end
 seenPulls=#p
 local reply=packet.reply;if type(reply)=='table'then
  if reply.ok and callbacks[reply.id]then local cb=callbacks[reply.id];callbacks[reply.id]=nil;if cb.action==reply.action then cb.run(reply.result)end
  elseif not reply.ok then callbacks[reply.id]=nil;notify('Action unavailable',reply.error or 'Please try again')end
 end
 if not packet.offline then offlineShown=false end
 if packet.offline and not offlineShown then offlineShown=true;showOffline(packet.offline)end
 render()
end)
UserInputService.InputBegan:Connect(function(input,processed)
 if input.KeyCode==Enum.KeyCode.Escape or input.KeyCode==Enum.KeyCode.ButtonB then if modal then closeModal()end;return end
 if processed or UserInputService:GetFocusedTextBox()then return end
 if modal then return end
 if input.KeyCode==Enum.KeyCode.ButtonL1 and s then for i=tab-1,1,-1 do if G.tabUnlocked(s,i)then changeTab(i);break end end
 elseif input.KeyCode==Enum.KeyCode.ButtonR1 and s then for i=tab+1,8 do if G.tabUnlocked(s,i)then changeTab(i);break end end end
end)
local renderAcc=0
RunService.RenderStepped:Connect(function(dt)
 renderAcc+=dt
 if ready and renderAcc>=.1 then renderAcc=0;render()end
 if s then
  local elapsed=math.min(.15,os.clock()-packetAt)
  for _,r in ipairs(rows)do
   if r.claimPulse.Visible then local p=(os.clock()%1.2)/1.2;r.claimPulse.Size=UDim2.fromScale(.92+.26*p,.92+.26*p);r.claimPulse.Edge.Transparency=p end
   local v=r.visual;if v and v.open and not v.idle and v.cycle>=.5 and r.frame.Visible and v.count~='0'and not s.starved[tab]then r.fill.Size=UDim2.fromScale(math.min(1,v.progress+elapsed/v.cycle),1)end end
 end
 local left=droneEnd-os.clock();drone.Visible=left>0 and modal==nil
 if drone.Visible then local progress=math.clamp(1-left/15,0,1);drone.Position=UDim2.new(progress,-70+140*progress,droneY,if prefs.fxLow then 0 else math.sin(os.clock()*4)*6)end
 if tooltipTarget and tooltipTarget.object.Parent and not modal and not tutorial.Visible then
  tip.Visible=true;tipText.Text=tooltipTarget.value();local p=UserInputService:GetMouseLocation()-root.AbsolutePosition;tip.Position=UDim2.fromOffset(math.clamp(p.X+12,4,math.max(4,root.AbsoluteSize.X-324)),math.clamp(p.Y+16,4,math.max(4,root.AbsoluteSize.Y-52)))
 else tip.Visible=false end
end)
UserInputService.WindowFocused:Connect(function()windowFocused=true;send('presence',{modal=modal~=nil,focused=true})end)
UserInputService.WindowFocusReleased:Connect(function()windowFocused=false;send('presence',{modal=modal~=nil,focused=false})end)
root:GetPropertyChangedSignal('AbsoluteSize'):Connect(function()layout()end)
-- Respect Roblox's preferred reduced motion when that platform setting is available.
pcall(function()systemReduced=GuiService.ReducedMotionEnabled==true;prefs.fxLow=systemReduced end)
pcall(function()local starter=game:GetService('StarterGui');starter:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack,false);starter:SetCoreGuiEnabled(Enum.CoreGuiType.Health,false);starter:SetCoreGuiEnabled(Enum.CoreGuiType.PlayerList,false)end)
layout();action:FireServer({action='hello'})
task.spawn(function()while not ready do task.wait(2);action:FireServer({action='hello'})end end)
