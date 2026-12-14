-- Original images without rbxassetid uploads. EditableImage displays embedded RGBA.
-- Clients where editable images are unavailable render sampled original colors
-- as native Frames. Art is viewport-lazy and disposed when offscreen/destroyed.
local AssetService=game:GetService('AssetService')
local RunService=game:GetService('RunService')
local Art={mode='pending'}
local folder=script.Parent:WaitForChild('ArtData')
local alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
local codes={};for i=1,#alphabet do codes[string.byte(alphabet,i)]=i-1 end
local function decode(s)
 local padding=if string.sub(s,-2)=='==' then 2 elseif string.sub(s,-1)=='=' then 1 else 0
 local out=buffer.create(#s/4*3-padding);local offset=0
 for i=1,#s,4 do
  local a,b,c,d=string.byte(s,i,i+3);local n=(codes[a] or 0)*262144+(codes[b] or 0)*4096+(codes[c] or 0)*64+(codes[d] or 0)
  for shift=16,0,-8 do if offset<buffer.len(out) then buffer.writeu8(out,offset,bit32.band(bit32.rshift(n,shift),255));offset+=1 end end
 end
 return out
end
local entries={}
local function release(entry)
 if entry.image then entry.image:Destroy();entry.image=nil end
 for _,child in ipairs(entry.frame:GetChildren()) do child:Destroy() end
 entry.loaded=false
end
local function paint(entry)
 local mod=folder:FindFirstChild(entry.id);if not mod then warn('DirtAI missing embedded art',entry.id);return end
 local data=require(mod)
 local success,err=pcall(function()
  local editable=AssetService:CreateEditableImage({Size=Vector2.new(data.w,data.h)})
  if not editable then error('EditableImage allocation unavailable') end
  entry.image=editable
  editable:WritePixelsBuffer(Vector2.zero,Vector2.new(data.w,data.h),decode(data.pixels))
  local label=Instance.new('ImageLabel');label.Name='OriginalArt';label.BackgroundTransparency=1;label.Size=UDim2.fromScale(1,1);label.ImageContent=Content.fromObject(editable);label.ScaleType=Enum.ScaleType.Stretch;label.ZIndex=entry.frame.ZIndex;label.Parent=entry.frame
 end)
 if success then Art.mode='EditableImage'
 else
  if entry.image then entry.image:Destroy();entry.image=nil end
  Art.mode='native pixel fallback'
  if not Art.warned then Art.warned=true;warn('DirtAI using embedded native art fallback:',err) end
  for _,r in ipairs(data.spans) do
   local f=Instance.new('Frame');f.Name='Pixel';f.BorderSizePixel=0;f.Position=UDim2.fromScale(r[1]/data.fw,r[2]/data.fh);f.Size=UDim2.fromScale(r[3]/data.fw,r[4]/data.fh);f.BackgroundColor3=Color3.fromRGB(r[5],r[6],r[7]);f.BackgroundTransparency=1-r[8]/255;f.ZIndex=entry.frame.ZIndex;f.Parent=entry.frame
  end
 end
 entry.loaded=true
end
function Art.attach(parent,id)
 local f=Instance.new('Frame');f.Name='Art_'..id;f.BackgroundTransparency=1;f.Size=UDim2.fromScale(1,1);f.ClipsDescendants=true;f.ZIndex=parent.ZIndex;f.Parent=parent
 local entry={frame=f,id=id,loaded=false};entries[f]=entry
 f.Destroying:Connect(function()if entry.image then entry.image:Destroy() end;entries[f]=nil end)
 return f
end
local function visible(frame)
 if not frame:IsDescendantOf(game) then return false end
 local p,size=frame.AbsolutePosition,frame.AbsoluteSize
 if size.X<=0 or size.Y<=0 then return false end
 local camera=workspace.CurrentCamera;local view=if camera then camera.ViewportSize else Vector2.new(1280,800)
 if p.X+size.X<0 or p.Y+size.Y<0 or p.X>view.X or p.Y>view.Y then return false end
 local ancestor=frame.Parent
 while ancestor do
  if ancestor:IsA('GuiObject') then
   if not ancestor.Visible then return false end
   if ancestor.ClipsDescendants then local ap,as=ancestor.AbsolutePosition,ancestor.AbsoluteSize;if p.X+size.X<ap.X or p.X>ap.X+as.X or p.Y+size.Y<ap.Y or p.Y>ap.Y+as.Y then return false end end
  elseif ancestor:IsA('ScreenGui') and not ancestor.Enabled then return false end
  ancestor=ancestor.Parent
 end
 return true
end
local elapsed=0
RunService.Heartbeat:Connect(function(dt)
 elapsed+=dt;if elapsed<.15 then return end;elapsed=0
 for _,entry in pairs(entries) do if entry.loaded and not visible(entry.frame) then release(entry) end end
 local budget=3
 for _,entry in pairs(entries) do if budget>0 and not entry.loaded and visible(entry.frame) then paint(entry);budget-=1 end end
end)
return Art
