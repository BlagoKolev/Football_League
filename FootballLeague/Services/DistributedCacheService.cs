using FootballLeague.Services.Contracts;
using Microsoft.Extensions.Caching.Distributed;
using System.Text.Json;

namespace FootballLeague.Services
{
    public class DistributedCacheService : IDistributedCacheService
    {
        private readonly IDistributedCache cache;

        const int CACHE_EXPIRATION_MINUTES = 2;

        public DistributedCacheService(IDistributedCache cache)
        {
            this.cache = cache;
        }

        public async Task<T> GetAsync<T>(string key)
        {
            var cachedData = await cache.GetStringAsync(key);
            if (cachedData == null)
            {
                return default;
            }

            return JsonSerializer.Deserialize<T>(cachedData);
        }

        public Task RemoveAsync(string key)
        {
            return this.cache.RemoveAsync(key);
        }

        public async Task SetAsync<T>(string key, T value, TimeSpan? absoluteExpirationRelativeToNow = null)
        {
            await this.cache.SetStringAsync(key, JsonSerializer.Serialize(value), new DistributedCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = absoluteExpirationRelativeToNow ?? TimeSpan.FromMinutes(CACHE_EXPIRATION_MINUTES)
            });
        }
    }
}
