#ifndef SCAP_BRIDGE_H
#define SCAP_BRIDGE_H

#include <stdbool.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

// Platform support and permissions
bool scap_is_supported(void);
bool scap_has_permission(void);
bool scap_request_permission(void);

// Target enumeration
char *scap_get_all_targets(void);
void scap_free_string(char *s);

// Capturer management
void *scap_create_capturer(void);
void scap_start_capture(void *capturer, void *context,
                        void (*callback)(void *context, uint32_t width,
                                         uint32_t height));
void scap_stop_capture(void *capturer);
void scap_free_capturer(void *capturer);

// Frame storage and saving
unsigned int scap_get_frame_count(void *capturer);
int scap_save_frames(void *capturer, const char *dir_path);
void scap_clear_frames(void *capturer);

#ifdef __cplusplus
}
#endif

#endif /* SCAP_BRIDGE_H */
