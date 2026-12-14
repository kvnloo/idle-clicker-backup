local G=require('../core');local V=require('../src/Presentation');local fixtures=require('./ui-fixtures');local n=0
for _,f in ipairs(fixtures)do local s=G.load(f.state);for k,expected in ipairs(f.rows)do local actual=V.row(s,f.tab,k,f.mode);for key,value in pairs(expected)do if key=='cycleText' and not actual.open then continue end;n+=1;assert(actual[key]==value,f.phase..' '..f.tab..' '..k..' '..f.mode..' '..key..': '..tostring(actual[key])..' != '..tostring(value))end end end
for _,v in ipairs({{999,'999'},{1000,'1.00 K'},{1e6,'1.00 M'},{'1e300','1.00 NoNg'},{'1e303','1.00e303'},{'9.999e999','1.00e1000'},{-10,'-10'}})do assert(V.fmt(v[1])==v[2],V.fmt(v[1]))end
print('PASS '..#fixtures..' actual main.js screens, '..n..' text/control assertions and numeric formatting')
