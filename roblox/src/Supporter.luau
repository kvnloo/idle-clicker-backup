-- Cosmetic only. No currency, progress, or server privileges are granted here.
return function(market, player, id, kind, apply)
 local function owns()
  local ok, value = pcall(market.UserOwnsGamePassAsync, market, player.UserId, id)
  if ok and value == true then apply() end
  return ok and value == false
 end
 market.PromptGamePassPurchaseFinished:Connect(function(who, pass, purchased)
  if purchased and who == player and pass == id then owns() end
 end)
 owns()
 return function()
  if not owns() then return nil end
  local ok, info = pcall(market.GetProductInfoAsync, market, id, kind)
  if not ok or type(info) ~= 'table' or info.IsForSale ~= true
   or type(info.PriceInRobux) ~= 'number' or not (info.PriceInRobux > 0) then return nil end
  if pcall(market.PromptGamePassPurchase, market, player, id) then return info.PriceInRobux end
  return nil
 end
end
