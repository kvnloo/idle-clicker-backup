-- Independent scientific decimal arithmetic. Same 15-17 digit precision model as
-- break_infinity, with a separate exponent; no 1e120/1e308 gameplay amount cap.
local Decimal = {}
Decimal.__index = Decimal
local function finite(x) return type(x)=='number' and x==x and math.abs(x)<math.huge end
local powers={}
for e=-323,308 do powers[e]=tonumber('1e'..e) end
local function p10(e) return powers[e] or 10^e end
local function raw(m,e)
 if m==0 then return setmetatable({mantissa=0,exponent=0},Decimal) end
 if not finite(m) or not finite(e) then return setmetatable({mantissa=0,exponent=0},Decimal) end
 local shift=math.floor(math.log10(math.abs(m)))
 if shift ~= 0 then
  if shift == -324 then m=m*1e323*10 else m=m/p10(shift) end
  e+=shift
 end
 return setmetatable({mantissa=m,exponent=e},Decimal)
end
function Decimal.new(x)
 if getmetatable(x)==Decimal then return x end
 if type(x)=='number' then return raw(x,0) end
 if type(x)=='string' then
  local m,e=string.match(x,'^%s*([%+%-]?[%d%.]+)[eE]([%+%-]?%d+)%s*$')
  if m then return raw(tonumber(m) or 0,tonumber(e) or 0) end
  return raw(tonumber(x) or 0,0)
 end
 return raw(0,0)
end
local D=Decimal.new
function Decimal.fromMantissaExponent(m,e) return raw(m,e) end
function Decimal:toNumber()
 if self.mantissa==0 then return 0 end
 if self.exponent>308 then return if self.mantissa<0 then -math.huge else math.huge end
 if self.exponent < -324 then return 0 end
 if self.exponent == -324 then return if self.mantissa>0 then 5e-324 else -5e-324 end
 local value=self.mantissa*p10(self.exponent)
 if self.exponent>=0 and finite(value) then local rounded=math.floor(value+.5); if math.abs(rounded-value)<1e-10 then return rounded end end
 return value
end
function Decimal:toString()
 if self.mantissa==0 then return '0' end
 -- Always retain a round-trippable decimal, including numbers below one.
 return string.format('%.17ge%d',self.mantissa,self.exponent)
end
Decimal.__tostring=Decimal.toString
function Decimal:cmp(other)
 local b=D(other); local a=self
 if a.mantissa==0 and b.mantissa==0 then return 0 end
 if a.mantissa<0 and b.mantissa>=0 then return -1 end
 if a.mantissa>=0 and b.mantissa<0 then return 1 end
 if a.mantissa==0 then return -1 end
 if b.mantissa==0 then return 1 end
 local sign=if a.mantissa<0 then -1 else 1
 if a.exponent~=b.exponent then return (if a.exponent>b.exponent then 1 else -1)*sign end
 return if a.mantissa==b.mantissa then 0 elseif a.mantissa>b.mantissa then 1 else -1
end
function Decimal:eq(b) return self:cmp(b)==0 end
function Decimal:lt(b) return self:cmp(b)<0 end
function Decimal:lte(b) return self:cmp(b)<=0 end
function Decimal:gt(b) return self:cmp(b)>0 end
function Decimal:gte(b) return self:cmp(b)>=0 end
function Decimal:abs() return raw(math.abs(self.mantissa),self.exponent) end
function Decimal:neg() return raw(-self.mantissa,self.exponent) end
function Decimal:add(other)
 local b=D(other)
 if self.mantissa==0 then return b end
 if b.mantissa==0 then return self end
 local hi,lo=self,b
 if hi.exponent<lo.exponent then hi,lo=lo,hi end
 if hi.exponent-lo.exponent>17 then return hi end
 -- break_infinity rounds aligned mantissas at 14 extra decimal places.
 local value=hi.mantissa*1e14+1e14*lo.mantissa*p10(lo.exponent-hi.exponent)
 return raw(math.floor(value+0.5),hi.exponent-14)
end
function Decimal:sub(b) return self:add(D(b):neg()) end
function Decimal:mul(other)
 if type(other)=='number' then
  if other<1e307 and other> -1e307 then return raw(self.mantissa*other,self.exponent) end
  return raw(1e-307*self.mantissa*other,self.exponent+307)
 end
 local b=D(other); return raw(self.mantissa*b.mantissa,self.exponent+b.exponent)
end
function Decimal:div(other) local b=D(other); if b.mantissa==0 then return D(0) end; return self:mul(raw(1/b.mantissa,-b.exponent)) end
function Decimal:log10() return self.exponent+math.log10(self.mantissa) end
function Decimal:pow(power)
 local p=if type(power)=='number' then power else D(power):toNumber()
 if p==0 then return D(1) end
 if self.mantissa==0 then return D(0) end
 if self.mantissa<0 and p%1~=0 then return D(0) end
 local e=self.exponent*p
 local m=math.abs(self.mantissa)^p
 if finite(m) and m>0 and e%1==0 then return raw((if self.mantissa<0 and p%2~=0 then -1 else 1)*m,e) end
 local trunc=if e>=0 then math.floor(e) else math.ceil(e)
 local m2=10^(p*math.log10(math.abs(self.mantissa))+(e-trunc))
 if finite(m2) and m2~=0 then return raw(m2,trunc) end
 local log=(self.exponent+math.log10(math.abs(self.mantissa)))*p
 local floor=math.floor(log)
 return raw((if self.mantissa<0 and p%2~=0 then -1 else 1)*10^(log-floor),floor)
end
function Decimal:sqrt() return raw((if self.exponent%2~=0 then 3.16227766016838 else 1)*math.sqrt(self.mantissa),math.floor(self.exponent/2)) end
function Decimal:floor()
 if self.exponent>=17 then return self end
 if self.exponent<0 then return D(if self.mantissa<0 then -1 else 0) end
 return D(math.floor(self:toNumber()))
end
function Decimal:ceil()
 if self.exponent>=17 then return self end
 return D(math.ceil(self:toNumber()))
end
function Decimal:min(b) b=D(b); return if self:lte(b) then self else b end
function Decimal:max(b) b=D(b); return if self:gte(b) then self else b end
Decimal.isDecimal=function(v) return getmetatable(v)==Decimal end
return Decimal
