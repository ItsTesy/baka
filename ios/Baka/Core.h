#include <TargetConditionals.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

char * _Nullable baka_init(const char * _Nonnull directory, const uint8_t * _Nonnull key, size_t length);
char * _Nullable baka_handle(const uint8_t * _Nonnull json, size_t length);
void baka_free(char * _Nonnull reply);

#if TARGET_OS_SIMULATOR
bool baka_simulate(const char * _Nonnull directory, const char * _Nonnull map, const uint8_t * _Nonnull key, size_t length);
#endif
