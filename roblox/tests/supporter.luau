local support = require('../src/Supporter')
local player = {UserId=7}
local owned, sold, prompted, listener = false, true, 0, nil
local market = {
 UserOwnsGamePassAsync=function(_, user, id)
  assert(user==7 and id==10)
  return owned
 end,
 GetProductInfoAsync=function() return {IsForSale=sold,PriceInRobux=25} end,
 PromptGamePassPurchase=function(_, who, id)
  assert(who==player and id==10)
  prompted+=1
 end,
 PromptGamePassPurchaseFinished={Connect=function(_,fn)listener=fn end},
}
local gold=false
local offer=support(market, player, 10, 'GamePass', function()gold=true end)
assert(offer() == 25 and prompted==1)
listener(player,10,false)
listener(player,11,true)
listener({},10,true)
assert(not gold)
sold=false
assert(not offer() and prompted==1)
owned=true
listener(player,10,true)
assert(gold and not offer() and prompted==1)
gold=false
support(market,player,10,'GamePass',function()gold=true end)
assert(gold)
market.UserOwnsGamePassAsync=function()error('offline')end
assert(not offer() and prompted==1)
print('PASS supporter cancel, unrelated completion, ownership, rejoin, off-sale and outage')
