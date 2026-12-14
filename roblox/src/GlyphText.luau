-- Original font sprites on native controls; shared, immutable atlas images.
-- Native Text remains the semantic content and the allocation/coverage fallback.
local Layout=require(script.Parent.GlyphLayout)
local AssetService=game:GetService('AssetService')
local RunService=game:GetService('RunService')
local T={mode='pending'}
local entries={};local atlases={};local pending={};local queued={}
local alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
local codes={};for i=1,#alphabet do codes[alphabet:byte(i)]=i-1 end
local function decode(s)
 local padding=if s:sub(-2)=='=='then 2 elseif s:sub(-1)=='='then 1 else 0
 local out=buffer.create(#s/4*3-padding);local offset=0
 for i=1,#s,4 do
  local a,b,c,d=s:byte(i,i+3);local n=(codes[a]or 0)*262144+(codes[b]or 0)*4096+(codes[c]or 0)*64+(codes[d]or 0)
  for shift=16,0,-8 do if offset<buffer.len(out)then buffer.writeu8(out,offset,bit32.band(bit32.rshift(n,shift),255));offset+=1 end end
 end
 return out
end
local function request(key)
 if atlases[key]~=nil then return atlases[key]end
 if not queued[key]then queued[key]=true;table.insert(pending,key)end
 return nil
end
local function loadOne()
 local key=table.remove(pending,1);if not key then return end
 local editable
 local ok,err=pcall(function()
  local data=require(script.Parent.GlyphData:FindFirstChild(key));local packed=decode(data.pixels)
  local raw=buffer.create(data.width*data.height*4);local cursor=0
  assert(buffer.len(packed)%6==0,'invalid glyph runs')
  for i=0,buffer.len(packed)-1,6 do
   local count=buffer.readu16(packed,i);local rgba=buffer.readu32(packed,i+2)
   assert(count>0 and cursor+count*4<=buffer.len(raw),'invalid glyph run bounds')
   for _=1,count do buffer.writeu32(raw,cursor,rgba);cursor+=4 end
  end
  assert(cursor==buffer.len(raw),'incomplete glyph atlas')
  editable=AssetService:CreateEditableImage({Size=Vector2.new(data.width,data.height)})
  assert(editable,'glyph image allocation unavailable');editable:WritePixelsBuffer(Vector2.zero,Vector2.new(data.width,data.height),raw)
  atlases[key]={image=editable,content=Content.fromObject(editable)}
 end)
 if not ok then
  if editable then editable:Destroy()end;atlases[key]=false
  if not T.warned then T.warned=true;warn('DirtAI original glyphs unavailable; native text retained:',err)end
 end
 T.mode=if T.warned or T.paintWarned then 'native text fallback (partial or full)'else 'original glyph atlases'
end
local function visible(o)
 local p,z=o.AbsolutePosition,o.AbsoluteSize;if z.X<=0 or z.Y<=0 then return false end
 local camera=workspace.CurrentCamera;local view=if camera then camera.ViewportSize else Vector2.new(1280,800)
 if p.X+z.X<0 or p.Y+z.Y<0 or p.X>view.X or p.Y>view.Y then return false end
 local a=o
 while a do
  if a:IsA('GuiObject')then
   if not a.Visible then return false end
   if a.ClipsDescendants then local ap,az=a.AbsolutePosition,a.AbsoluteSize;if p.X+z.X<ap.X or p.Y+z.Y<ap.Y or p.X>ap.X+az.X or p.Y>ap.Y+az.Y then return false end end
  elseif a:IsA('ScreenGui')and not a.Enabled then return false end
  a=a.Parent
 end
 return o:IsDescendantOf(game)
end
local function status(entry,value)
 if entry.object:GetAttribute('GlyphStatus')~=value then entry.object:SetAttribute('GlyphStatus',value)end
end
local function native(entry,alpha)
 entry.object.TextTransparency=alpha
end
local function clear(entry)
 if entry.layer then entry.layer:Destroy();entry.layer=nil end
 entry.signature=nil;native(entry,entry.alpha)
end
function T.measure(o,value,size,width)
 local key=o:GetAttribute('GlyphFace');if not key then return nil end
 return Layout.layout(value,key,size,width,o.TextWrapped==true,o.RichText==true,
  if o:GetAttribute('CssLineHeight')then size*o:GetAttribute('CssLineHeight')else nil,o:GetAttribute('GlyphTracking'))
end
function T.attach(o,key)
 if not Layout.metrics[key]then return end
 o:SetAttribute('GlyphFace',key)
 if entries[o]then return end
 local entry={object=o,alpha=o.TextTransparency or 0};entries[o]=entry;status(entry,'pending')
 o.Destroying:Connect(function()entries[o]=nil end)
end
-- Semantic opacity has one owner. Never infer it from TextTransparency: the
-- renderer itself sets that property and engine signals can arrive deferred.
function T.opacity(o,alpha)
 alpha=math.clamp(alpha,0,1);o:SetAttribute('GlyphOpacity',alpha)
 local entry=entries[o]
 if not entry then o.TextTransparency=alpha;return end
 if entry.alpha~=alpha then
  entry.alpha=alpha;entry.signature=nil
  if entry.layer then for _,g in ipairs(entry.layer:GetChildren())do g.ImageTransparency=alpha end end
 end
 native(entry,if entry.layer then 1 else alpha)
end
local function paint(entry)
 local o=entry.object
 if not visible(o)or o.Text==''or entry.alpha>=1 or o:GetAttribute('GlyphDisabled')then if entry.layer then clear(entry)end;if not o:GetAttribute('GlyphError')then status(entry,'inactive')end;return end
 local z=o.AbsoluteSize;local pad=o:FindFirstChildWhichIsA('UIPadding')
 local function inset(name,extent)local p=pad and pad[name];return if p then p.Offset+p.Scale*extent else 0 end
 -- Child coordinates already include UIPadding in Roblox; reserve its content box once.
 local left,right=inset('PaddingLeft',z.X),inset('PaddingRight',z.X)
 local top,bottom=inset('PaddingTop',z.Y),inset('PaddingBottom',z.Y)
 local border=o:GetAttribute('GlyphInset')or 0
 left+=border;right+=border;top+=border;bottom+=border
 local width,height=math.max(1,z.X-left-right),math.max(1,z.Y-top-bottom)
 if o.AutomaticSize==Enum.AutomaticSize.Y then entry.autoHeight=true;o.AutomaticSize=Enum.AutomaticSize.None end
 local size=o:GetAttribute('CssTextSize')or o.TextSize
 local sig=table.concat({o.Text,o:GetAttribute('GlyphFace'),size,width,height,tostring(o.TextColor3),entry.alpha,tostring(o.TextXAlignment),tostring(o.TextYAlignment),tostring(o.TextTruncate),tostring(o.RichText),tostring(o.TextWrapped),o.ZIndex,o:GetAttribute('CssLineHeight')or 0,o:GetAttribute('GlyphTracking')or -1,border},'|')
 if entry.signature==sig and entry.layer then native(entry,1);status(entry,'original glyphs');return end
 local flow=T.measure(o,o.Text,size,if o.TextWrapped then width else 100000)
 if not flow then clear(entry);status(entry,'native: unsupported text');if entry.autoHeight then o.AutomaticSize=Enum.AutomaticSize.Y end;return end
 if entry.autoHeight then
  height=math.ceil(flow.height);o.Size=UDim2.new(o.Size.X.Scale,o.Size.X.Offset,0,height+top+bottom)
 end
 local needed={};local count=0;for _,line in ipairs(flow.lines)do for _,c in ipairs(line.items)do needed[c.key]=true;count+=1 end end
 if count>1024 then clear(entry);status(entry,'native: glyph count limit');return end
 for key in pairs(needed)do if not request(key)then clear(entry);status(entry,if atlases[key]==false then 'native: atlas unavailable'else 'native: waiting for atlas');return end end
 if entry.layer then entry.layer:Destroy()end
 local layer=Instance.new('Frame');layer.Name='OriginalGlyphs';layer.BackgroundTransparency=1;layer.BorderSizePixel=0
 layer.Position=UDim2.fromOffset(border,border);layer.Size=UDim2.new(1,-2*border,1,-2*border);layer.ClipsDescendants=true;layer.ZIndex=o.ZIndex;layer.Parent=o;entry.layer=layer
 local y=if o.TextYAlignment==Enum.TextYAlignment.Top then 0 elseif o.TextYAlignment==Enum.TextYAlignment.Bottom then height-flow.height else (height-flow.height)/2
 local labels=0
 for _,row in ipairs(flow.lines)do
  local items=row.items;local rowWidth=row.width
  if o.TextTruncate==Enum.TextTruncate.AtEnd and rowWidth>width then
   local face=Layout.metrics[o:GetAttribute('GlyphFace')];local g=face.glyphs['…'];local advance=g.advance*flow.scale
   local kept={};local lastX=0
   for _,c in ipairs(items)do if c.x+c.g.advance*flow.scale+advance>width then break end;table.insert(kept,c);lastX=c.x+c.g.advance*flow.scale end
   table.insert(kept,{g=g,key=o:GetAttribute('GlyphFace'),x=lastX,text='…'});items=kept;rowWidth=lastX+advance
  end
  local x=if o.TextXAlignment==Enum.TextXAlignment.Left then 0 elseif o.TextXAlignment==Enum.TextXAlignment.Right then width-rowWidth else (width-rowWidth)/2
  local baseline=y+(flow.lineHeight-flow.ascent-flow.descent)/2+flow.ascent
  for _,c in ipairs(items)do
   local g=c.g
   if g.w>0 and labels<1024 then
    local image=Instance.new('ImageLabel');image.Name='Glyph';image.BackgroundTransparency=1;image.BorderSizePixel=0;image.Active=false
    image.ImageContent=atlases[c.key].content;image.ImageRectOffset=Vector2.new(g.x-1,g.y-1);image.ImageRectSize=Vector2.new(g.w+2,g.h+2)
    image.ImageColor3=if g.colored==1 then Color3.new(1,1,1)else o.TextColor3;image.ImageTransparency=entry.alpha
    -- UDim offsets are integers. Scale preserves fractional advances and glyph
    -- extents inside the measured content box, especially at small font sizes.
    image.Position=UDim2.fromScale((x+c.x+(g.left-1)*flow.scale)/width,(baseline+(g.top-1)*flow.scale)/height);image.Size=UDim2.fromScale((g.w+2)*flow.scale/width,(g.h+2)*flow.scale/height);image.ZIndex=o.ZIndex;image.Parent=layer;labels+=1
   end
  end
  y+=flow.lineHeight
 end
 entry.signature=sig;native(entry,1);status(entry,'original glyphs')
end
local elapsed=0
RunService.Heartbeat:Connect(function(dt)
 -- Only one newly written EditableImage per frame, then immutable/shared.
 loadOne();elapsed+=dt;if elapsed<.1 then return end;elapsed=0
 for _,entry in pairs(entries)do
  local ok,err=pcall(paint,entry)
  if not ok then clear(entry);status(entry,'native: paint error');entry.object:SetAttribute('GlyphError',tostring(err));entry.object:SetAttribute('GlyphDisabled',true);T.mode='native text fallback (partial or full)';if not T.paintWarned then T.paintWarned=true;warn('DirtAI glyph control fallback:',err)end end
 end
end)
return T
