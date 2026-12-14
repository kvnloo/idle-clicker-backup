"""Assemble hand-written Luau and embedded art into DirtAI-09.rbxlx.
This is a local XML place writer, not a compiler, translator, installer or publisher.
"""
from pathlib import Path
import xml.etree.ElementTree as E
import hashlib, json, os, re
ROOT=Path(__file__).resolve().parent
root=E.Element('roblox',{'xmlns:xmime':'http://www.w3.org/2005/05/xmlmime','xmlns:xsi':'http://www.w3.org/2001/XMLSchema-instance','version':'4'})
E.SubElement(root,'External').text='null';E.SubElement(root,'External').text='nil'
serial=0
sources=[]
def item(parent,cls,name,path=None):
    global serial
    serial+=1
    node=E.SubElement(parent,'Item',{'class':cls,'referent':f'RBX{serial:08X}'})
    props=E.SubElement(node,'Properties');E.SubElement(props,'string',name='Name').text=name
    if path:
        source=(ROOT/path).read_text()
        E.SubElement(props,'ProtectedString',name='Source').text=source
        sources.append({'name':name,'class':cls,'path':str(path),'sha256':hashlib.sha256(source.encode()).hexdigest()})
    return node
def prop(node,kind,name,value):E.SubElement(node.find('Properties'),kind,name=name).text=str(value)
workspace=item(root,'Workspace','Workspace');prop(workspace,'bool','FilteringEnabled','true')
lighting=item(root,'Lighting','Lighting')
rs=item(root,'ReplicatedStorage','ReplicatedStorage');modules=item(rs,'Folder','DirtAI')
for name,path in [('Core','core.luau'),('Decimal','src/Decimal.luau'),('Catalog','src/Catalog.luau'),('Presentation','src/Presentation.luau'),('ClientPacket','src/ClientPacket.luau'),('Art','src/Art.luau'),('FontMetrics','src/FontMetrics.luau'),('GlyphMetrics','src/GlyphMetrics.luau'),('GlyphLayout','src/GlyphLayout.luau'),('GlyphText','src/GlyphText.luau')]:item(modules,'ModuleScript',name,path)
# Authority-only modules never replicate to clients.
ss=item(root,'ServerScriptService','ServerScriptService');authority=item(ss,'Folder','DirtAuthority')
# Server modules resolve sibling Core/Decimal/Catalog. A private copy avoids any
# dependence on client-visible modules for the authority's require graph.
for name,path in [('Core','core.luau'),('Decimal','src/Decimal.luau'),('Catalog','src/Catalog.luau'),('Session','src/Session.luau'),('Persistence','src/Persistence.luau')]:item(authority,'ModuleScript',name,path)
art=item(modules,'Folder','ArtData')
for path in sorted((ROOT/'src/ArtData').glob('*.luau')):item(art,'ModuleScript',path.stem,path.relative_to(ROOT))
glyphs=item(modules,'Folder','GlyphData')
for path in sorted((ROOT/'src/GlyphData').glob('*.luau')):item(glyphs,'ModuleScript',path.stem,path.relative_to(ROOT))
item(modules,'RemoteEvent','Action');item(modules,'RemoteEvent','Update')
server=item(ss,'Script','DirtServer','server.luau')
sg=item(root,'StarterGui','StarterGui');screen=item(sg,'ScreenGui','DirtAI')
prop(screen,'bool','ResetOnSpawn','false');prop(screen,'bool','IgnoreGuiInset','true');prop(screen,'int','DisplayOrder',10);prop(screen,'token','ZIndexBehavior',1)
client=item(screen,'LocalScript','Client','ui.luau')
pass_id=os.getenv('ROBLOX_PASS_ID')
if pass_id:
    if not re.fullmatch('[1-9][0-9]{0,15}',pass_id) or int(pass_id)>2**53-1:
        raise ValueError('Invalid supporter pass ID')
    support=item(client,'ModuleScript','Supporter','src/Supporter.luau')
    prop(item(support,'IntValue','PassId'),'int64','Value',pass_id)
item(root,'StarterPlayer','StarterPlayer')
root_path=ROOT/'DirtAI-09.rbxlx'
E.ElementTree(root).write(root_path,encoding='utf-8',xml_declaration=False)
(ROOT/'place-manifest.json').write_text(json.dumps({'file':root_path.name,'bytes':root_path.stat().st_size,'sha256':hashlib.sha256(root_path.read_bytes()).hexdigest(),'sources':sources},indent=2))
print(f'{root_path.name}: {root_path.stat().st_size:,} bytes; {len(sources)} embedded scripts/modules')
