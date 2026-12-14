-- Behavioral contract from the request, independent of implementation details.
local passed, failed = 0, 0
local function test(name, fn)
 local ok, err = pcall(fn)
 if ok then passed += 1; print('PASS', name) else failed += 1; print('FAIL', name, err) end
end
local ok, G = pcall(require, '../core')
test('fresh run starts with ten Energy', function() assert(ok); local s=G.newState(); assert(s.cur[1]:eq(10)) end)
test('a bought Campfire stays idle without a tap or card', function() assert(ok); local s=G.newState(); G.buy(s,1,1,1); G.tick(s,10); assert(s.earned[1]:eq(0)) end)
test('one tap completes only one manual cycle', function() assert(ok); local s=G.newState(); s.noAch=true; G.buy(s,1,1,1); G.startCycle(s,1,1); G.tick(s,10); assert(s.earned[1]:eq(1)); G.tick(s,10); assert(s.earned[1]:eq(1)) end)
test('amounts exceed IEEE double range without an artificial cap', function() assert(ok); local n=G.D('1e500'):mul('1e600'); assert(n:gt('1e1099')); assert(n:lt('1e1101')) end)
test('test harness detects a failed assertion', function() local success=pcall(function() assert(false) end); assert(not success) end)
print(string.format('%d passed; %d failed',passed,failed))
assert(failed==0, 'acceptance failures')
