-- Narrow UI event/instance mock, not a renderer or Roblox engine certification.
local Mock={}
local function signal()
 local s={connections={}}
 function s:Connect(fn)local c={Connected=true,fn=fn};function c:Disconnect()self.Connected=false end;table.insert(self.connections,c);return c end
 function s:Once(fn)local c;c=self:Connect(function(...)c:Disconnect();fn(...)end);return c end
 function s:Fire(...)for _,c in ipairs(table.clone(self.connections))do if c.Connected then c.fn(...)end end end
 return s
end
Mock.signal=signal
local function vec(x,y)return setmetatable({X=x,Y=y},{__add=function(a,b)return vec(a.X+b.X,a.Y+b.Y)end,__sub=function(a,b)return vec(a.X-b.X,a.Y-b.Y)end})end
Mock.Vector2={new=vec,zero=vec(0,0)}
Mock.UDim={new=function(s,o)return{Scale=s,Offset=o}end}
local function dim(x,a,y,b)return setmetatable({X={Scale=x,Offset=a},Y={Scale=y,Offset=b}},{__sub=function(u,v)return dim(u.X.Scale-v.X.Scale,u.X.Offset-v.X.Offset,u.Y.Scale-v.Y.Scale,u.Y.Offset-v.Y.Offset)end})end
Mock.UDim2={new=dim,fromOffset=function(x,y)return dim(0,x,0,y)end,fromScale=function(x,y)return dim(x,0,y,0)end}
Mock.Color3={fromHex=function(x)return x end,fromRGB=function(...)return{...}end}
Mock.Enum=setmetatable({},{__index=function(t,k)local v=setmetatable({},{__index=function(tt,kk)rawset(tt,kk,k..'.'..kk);return tt[kk]end});rawset(t,k,v);return v end})
Mock.Font={fromEnum=function(f)return{Family=f,Weight=Mock.Enum.FontWeight.Regular}end}
Mock.NumberSequence={new=function(...)return{...}end};Mock.NumberSequenceKeypoint=Mock.NumberSequence;Mock.ColorSequence=Mock.NumberSequence;Mock.TweenInfo=Mock.NumberSequence
local methods={}
local all={}
local guiClasses={Frame=true,TextLabel=true,TextButton=true,ImageLabel=true,ImageButton=true,TextBox=true,ScrollingFrame=true}
local signalNames={Activated=true,MouseEnter=true,MouseLeave=true,SelectionGained=true,SelectionLost=true,MouseButton2Click=true,FocusLost=true,Destroying=true,InputBegan=true,OnClientEvent=true,RenderStepped=true,Heartbeat=true,WindowFocused=true,WindowFocusReleased=true}
local mt={}
function mt.__index(self,k)
 if methods[k]then return methods[k]end
 local p=rawget(self,'props')
 if p[k]~=nil then return p[k]end
 if signalNames[k]then p[k]=signal();return p[k]end
 for _,v in ipairs(rawget(self,'children'))do if v.Name==k then return v end end
 return nil
end
function mt.__newindex(self,k,v)
 local p=rawget(self,'props')
 if k=='Parent'then
  if p.Parent then local i=table.find(p.Parent.children,self);if i then table.remove(p.Parent.children,i)end end
  if v then table.insert(v.children,self)end
 end
 p[k]=v
end
function Mock.instance(class)
 local o=setmetatable({props={ClassName=class,Name=class,Visible=true,Enabled=true,ZIndex=1,AbsoluteSize=vec(1000,500),AbsolutePosition=vec(0,0),Size=dim(1,0,0,24),Position=dim(0,0,0,0),Text='',TextBounds=vec(100,24),AbsoluteContentSize=vec(100,100)},children={},attributes={},signals={}},mt);table.insert(all,o);return o
end
Mock.Instance={new=Mock.instance}
function methods:IsA(class)return self.ClassName==class or (class=='GuiObject'and guiClasses[self.ClassName])or(class=='GuiButton'and(self.ClassName=='TextButton'or self.ClassName=='ImageButton'))end
function methods:GetChildren()return table.clone(self.children)end
function methods:GetDescendants()local a={};for _,c in ipairs(self.children)do table.insert(a,c);for _,v in ipairs(c:GetDescendants())do table.insert(a,v)end end;return a end
function methods:FindFirstChild(name,recursive)for _,c in ipairs(self.children)do if c.Name==name then return c end;if recursive then local v=c:FindFirstChild(name,true);if v then return v end end end;return nil end
function methods:FindFirstChildWhichIsA(class)for _,c in ipairs(self.children)do if c:IsA(class)then return c end end;return nil end
function methods:WaitForChild(name)local o=self:FindFirstChild(name);assert(o,self.Name..' missing '..name);return o end
function methods:Destroy()self.Destroying:Fire();for _,c in ipairs(self:GetChildren())do c:Destroy()end;self.Parent=nil end
function methods:GetPropertyChangedSignal(p)self.signals[p]=self.signals[p]or signal();return self.signals[p]end
function methods:SetAttribute(k,v)self.attributes[k]=v end
function methods:GetAttribute(k)return self.attributes[k]end
function methods:CaptureFocus()end
function methods:IsDescendantOf(other)local p=self;while p do if p==other then return true end;p=p.Parent end;return false end
local function emptyService()return Mock.instance('Service')end
function Mock.setup(G,Session,V)
 local services={};local game=Mock.instance('DataModel')
 function game:GetService(name)if not services[name]then services[name]=emptyService()end;return services[name]end
 local rs=game:GetService('ReplicatedStorage');local folder=Mock.instance('Folder');folder.Name='DirtAI';folder.Parent=rs
 for _,name in ipairs({'Core','Presentation','Art','ClientPacket','FontMetrics','GlyphText'})do local m=Mock.instance('ModuleScript');m.Name=name;m.Parent=folder end
 local action=Mock.instance('RemoteEvent');action.Name='Action';action.Parent=folder
 local update=Mock.instance('RemoteEvent');update.Name='Update';update.Parent=folder
 local gui=Mock.instance('ScreenGui');gui.Name='DirtAI';gui.Parent=game
 local script=Mock.instance('LocalScript');script.Parent=gui
 local tasks={}
 local task={defer=function(fn)table.insert(tasks,fn)end,delay=function(_,fn)table.insert(tasks,fn)end,spawn=function(fn)fn()end,wait=function()error('unexpected blocking wait in mock')end}
 local textService=game:GetService('TextService');function textService:GetTextSize(value,size,_,bounds)return vec(math.min(bounds.X,#value*size*.5),math.max(1,math.ceil(#value*size*.5/bounds.X))*size)end
 function textService:GetTextBoundsAsync(p)local value=if p.RichText then p.Text:gsub('<[^>]+>','')else p.Text;local chars=utf8.len(value)or #value;return vec(math.min(p.Width,chars*p.Size*(self.advance or .5)),math.max(1,math.ceil(chars*p.Size*(self.advance or .5)/p.Width))*p.Size)end
 local tweens=game:GetService('TweenService');function tweens:Create(o,_,props)local tween={Completed=signal()};function tween:Play()for k,v in pairs(props)do o[k]=v end end;return tween end
 local input=game:GetService('UserInputService');function input:GetFocusedTextBox()return nil end;function input:GetMouseLocation()return vec(50,50)end
 local starter=game:GetService('StarterGui');function starter:SetCoreGuiEnabled()end
 local art={attach=function(parent,id)local f=Mock.instance('Frame');f.Name='Art_'..id;f.Parent=parent;return f end}
 local session=Session.new(1000)
 session.saveStatus='Mock session'
 local now=1000
 local function send(reply)local p=Session.snapshot(session,now);p.reply=reply;update.OnClientEvent:Fire(p)end
 function action:FireServer(m)
  if m.action=='hello'then send();return end
  now+=.1;local reply=Session.dispatch(session,m,now);reply.id=m.id;reply.action=m.action;send(reply)
 end
 local glyphLayout=require('../src/GlyphLayout')
 local glyphText={opacity=function(o,a)o:SetAttribute('GlyphOpacity',a);o.TextTransparency=a end,mode='mock (not rendered)',attach=function(o,key)if glyphLayout.metrics[key]then o:SetAttribute('GlyphFace',key)end end,measure=function(o,value,size,width)
  local key=o:GetAttribute('GlyphFace');if not key or not glyphLayout.metrics[key]then return nil end
  return glyphLayout.layout(value,key,size,width,o.TextWrapped==true,o.RichText==true,if o:GetAttribute('CssLineHeight')then size*o:GetAttribute('CssLineHeight')else nil,o:GetAttribute('GlyphTracking'))
 end}
 local function req(m)if m.Name=='GlyphText'then return glyphText elseif m.Name=='Core'then return G elseif m.Name=='Presentation'then return V elseif m.Name=='ClientPacket'then return require('../src/ClientPacket') elseif m.Name=='FontMetrics'then return require('../src/FontMetrics') elseif m.Name=='Art'then return art end;error('unexpected require')end
 return {game=game,script=script,task=task,require=req,gui=gui,session=session,send=send,services=services,tasks=tasks,all=all}
end
return Mock
