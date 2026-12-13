using Microsoft.Extensions.Logging;
using StackExchange.Redis;
using System.Text.Json;

namespace DMS.BUSINESS.Common.Cache
{
    public class RedisCacheService : ICacheService
    {
        private static readonly TimeSpan DefaultExpiry = TimeSpan.FromMinutes(20);
        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNameCaseInsensitive = true
        };

        private readonly IConnectionMultiplexer? _redis;
        private readonly ILogger<RedisCacheService> _logger;

        public RedisCacheService(IConnectionMultiplexer? redis, ILogger<RedisCacheService> logger)
        {
            _redis = redis;
            _logger = logger;
        }

        public async Task<T?> GetAsync<T>(string key)
        {
            if (_redis == null || !_redis.IsConnected)
            {
                _logger.LogWarning("Redis is not connected. Cache miss fallback to DB for key {Key}.", key);
                return default;
            }

            try
            {
                var db = _redis.GetDatabase();
                var value = await db.StringGetAsync(key);
                if (value.IsNullOrEmpty)
                {
                    return default;
                }

                return JsonSerializer.Deserialize<T>(value!, JsonOptions);
            }
            catch (RedisConnectionException ex)
            {
                _logger.LogWarning(ex, "Redis connection error on GetAsync for key {Key}. Falling back to DB.", key);
                return default;
            }
            catch (RedisTimeoutException ex)
            {
                _logger.LogWarning(ex, "Redis timeout on GetAsync for key {Key}. Falling back to DB.", key);
                return default;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Unexpected error on Redis GetAsync for key {Key}. Falling back to DB.", key);
                return default;
            }
        }

        public async Task SetAsync<T>(string key, T value, TimeSpan? expiry = null)
        {
            if (value == null || _redis == null || !_redis.IsConnected)
            {
                return;
            }

            try
            {
                var db = _redis.GetDatabase();
                var serialized = JsonSerializer.Serialize(value, JsonOptions);
                await db.StringSetAsync(key, serialized, expiry ?? DefaultExpiry);
            }
            catch (RedisConnectionException ex)
            {
                _logger.LogWarning(ex, "Redis connection error on SetAsync for key {Key}.", key);
            }
            catch (RedisTimeoutException ex)
            {
                _logger.LogWarning(ex, "Redis timeout on SetAsync for key {Key}.", key);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Unexpected error on Redis SetAsync for key {Key}.", key);
            }
        }

        public async Task RemoveAsync(string key)
        {
            if (_redis == null || !_redis.IsConnected)
            {
                return;
            }

            try
            {
                var db = _redis.GetDatabase();
                await db.KeyDeleteAsync(key);
            }
            catch (RedisConnectionException ex)
            {
                _logger.LogWarning(ex, "Redis connection error on RemoveAsync for key {Key}.", key);
            }
            catch (RedisTimeoutException ex)
            {
                _logger.LogWarning(ex, "Redis timeout on RemoveAsync for key {Key}.", key);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Unexpected error on Redis RemoveAsync for key {Key}.", key);
            }
        }

        public async Task RemoveByPrefixAsync(string prefix)
        {
            if (_redis == null || !_redis.IsConnected)
            {
                return;
            }

            try
            {
                var db = _redis.GetDatabase();
                foreach (var endpoint in _redis.GetEndPoints())
                {
                    var server = _redis.GetServer(endpoint);
                    if (!server.IsConnected)
                    {
                        continue;
                    }

                    var keys = new List<RedisKey>();
                    await foreach (var key in server.KeysAsync(pattern: $"{prefix}*"))
                    {
                        keys.Add(key);
                    }

                    if (keys.Count > 0)
                    {
                        await db.KeyDeleteAsync(keys.ToArray());
                    }
                }
            }
            catch (RedisConnectionException ex)
            {
                _logger.LogWarning(ex, "Redis connection error on RemoveByPrefixAsync for prefix {Prefix}.", prefix);
            }
            catch (RedisTimeoutException ex)
            {
                _logger.LogWarning(ex, "Redis timeout on RemoveByPrefixAsync for prefix {Prefix}.", prefix);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Unexpected error on Redis RemoveByPrefixAsync for prefix {Prefix}.", prefix);
            }
        }
    }
}
