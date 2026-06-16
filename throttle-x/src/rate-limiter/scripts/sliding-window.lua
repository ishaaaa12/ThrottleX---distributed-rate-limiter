local key = KEYS[1]

local now = tonumber(ARGV[1])
local windowStart = tonumber(ARGV[2])
local member = ARGV[3]
local ttl = tonumber(ARGV[4])

redis.call("ZREMRANGEBYSCORE", key, 0, windowStart)

redis.call("ZADD", key, now, member)

local count = redis.call("ZCARD", key)

redis.call("EXPIRE", key, ttl)

return count
