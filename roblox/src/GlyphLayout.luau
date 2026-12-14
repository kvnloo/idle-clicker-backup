-- Pure text layout from original browser font metrics. No image/engine dependency.
local Metrics=if script then require(script.Parent.GlyphMetrics)else require('./GlyphMetrics')
local L={metrics=Metrics}
function L.layout(value,key,size,width,wrap,rich,leading,tracking)
 local face=Metrics[key];if not face then return nil end
 local chars={};local bold=false;local pos=1
 while pos<=#value do
  local tag=if rich then value:sub(pos):match('^<[^>]+>')else nil
  if tag then
   if tag=='<b>'then bold=true elseif tag=='</b>'then bold=false else return nil end
   pos+=#tag
  else
   local stop=utf8.offset(value,2,pos)or (#value+1);local c=value:sub(pos,stop-1);pos=stop
   if c~='️'and c~='︎'then
    local k=if bold and key:match('^TitilliumWeb_')then 'TitilliumWeb_Bold'else key
    local f=Metrics[k];local g=f.glyphs[c]
    if c~='\n'and not g then return nil end
    table.insert(chars,{text=c,key=k,g=g})
   end
  end
 end
 local scale=size/face.size;local space=tracking or .17
 local lines={{items={},width=0}};local line=lines[1]
 local function append(c)
  local last=line.items[#line.items];local kern=if last and last.key==c.key then (Metrics[c.key].kern[last.text..c.text]or 0)*scale else 0
  c.x=line.width+kern;table.insert(line.items,c);line.width=c.x+c.g.advance*scale+space
 end
 local function newline()line={items={},width=0};table.insert(lines,line)end
 local i=1
 while i<=#chars do
  local c=chars[i]
  if c.text=='\n'then newline();i+=1
  elseif c.text==' 'then
   if #line.items>0 then append(c)end;i+=1
  else
   local j=i;local wordWidth=0;local prev=nil
   while j<=#chars and chars[j].text~=' 'and chars[j].text~='\n'do
    local t=chars[j];local kern=if prev and prev.key==t.key then (Metrics[t.key].kern[prev.text..t.text]or 0)*scale else 0
    wordWidth+=t.g.advance*scale+space+kern;prev=t;j+=1
   end
   if wrap and line.width+wordWidth>width+.01 and #line.items>0 then
    while #line.items>0 and line.items[#line.items].text==' 'do local last=table.remove(line.items);line.width=last.x end
    newline()
   end
   for n=i,j-1 do append(chars[n])end;i=j
  end
 end
 local maxWidth=0;for _,row in ipairs(lines)do maxWidth=math.max(maxWidth,row.width)end
 local lineHeight=leading or math.floor((face.ascent+face.descent)*scale+.5)
 return {lines=lines,width=maxWidth,height=#lines*lineHeight,lineHeight=lineHeight,scale=scale,ascent=face.ascent*scale,descent=face.descent*scale}
end
return L
