/* 模擬的 Steam 函式庫（v0.9.220）：只給 smoke-steam.mjs 在 Linux 上測「遊戲跟 Steam 說話」那一段，不進包、不上架。
   沒有 Steamworks SDK 的內容，只照公開文件的行為寫這幾個函式：
   - 非同步的結果只取得到一次，誰先取走就是誰的（ISteamUtils 文件：取過的 handle 不再存在）；
   - ManualDispatch 的 RunFrame 把完成的呼叫排成 SteamAPICallCompleted_t（703），GetNextCallback 一個一個拿。
   環境變數：MOCK_MODE=ok（照常）、frame（要先 RunFrame 才查得到完成，試備援那條路）、fail（連線失敗）、mute（永遠不回）；MOCK_LOG 記下成就與上傳。 */
#include <stdint.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#define E __attribute__((visibility("default")))
#pragma pack(push, 4)   /* Linux 的回呼結構照 4 位元組對齊（Windows 是 8） */
typedef struct { uint64_t board; uint8_t found; } Find;                                                              /* 1104 */
typedef struct { uint64_t board, entries; int32_t n; } Down;                                                         /* 1105 */
typedef struct { uint8_t ok; uint64_t board; int32_t score; uint8_t changed; int32_t now, prev; } Up;                /* 1106 */
typedef struct { uint64_t id; int32_t rank, score, nd; uint64_t ugc; } Entry;
typedef struct { uint64_t call; int32_t cb; uint32_t size; } Done;                                                   /* 703 */
typedef struct { int32_t user, cb; uint8_t *param; int32_t size; } Msg;
#pragma pack(pop)
#define ME 76561198000000001ull
#define NB 8
#define NC 256
#define NE 40
typedef struct { int used, seen; uint64_t id; int cb, size; double at; uint8_t buf[64]; } Call;
typedef struct { uint64_t who; int score, nd, det[8]; } Row;
typedef struct { char name[64]; int n; Row row[NE]; } Board;
static Call calls[NC]; static uint64_t nextCall = 0xF00D000000000001ull; static Board boards[NB]; static int nBoards;
static uint64_t queue[NC]; static int qn; static Done cur; static int hasCur; static Row view[64][NE]; static int viewN[64], viewRank[64][NE], nv;
static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec * 1000.0 + t.tv_nsec / 1e6; }
static int mode(const char *m) { const char *e = getenv("MOCK_MODE"); return e && !strcmp(e, m); }
static void note(const char *a, const char *b, int n) { const char *p = getenv("MOCK_LOG"); FILE *f = p ? fopen(p, "a") : NULL; if (f) { fprintf(f, "%s %s %d\n", a, b, n); fclose(f); } }
static uint64_t post(int cb, const void *d, int size) {
  for (int i = 0; i < NC; i++) if (!calls[i].used) { Call *c = &calls[i]; c->used = 1; c->seen = 0; c->id = nextCall += 0x10001; c->cb = cb; c->size = size; c->at = now() + 120; memcpy(c->buf, d, size); return c->id; }
  return 0; }
static Call *get(uint64_t id) { for (int i = 0; i < NC; i++) if (calls[i].used && calls[i].id == id) return &calls[i]; return NULL; }
static bool ready(Call *c) { return c && !mode("mute") && now() >= c->at; }
static bool take(uint64_t id, void *buf, int size, int cb, bool *failed) {   /* 取走就沒了 */
  Call *c = get(id); if (failed) *failed = false; if (!ready(c) || c->cb != cb || c->size != size) return false;
  if (mode("fail")) { if (failed) *failed = true; } else memcpy(buf, c->buf, size); c->used = 0; return true; }
/* 初始化與各介面 */
E int SteamAPI_InitFlat(char *e) { if (e) e[0] = 0; return 0; }
E void SteamAPI_Shutdown(void) {}
E int SteamAPI_GetHSteamPipe(void) { return 1; }
#define IFACE(n) E void *n(void) { static int x; return &x; }
IFACE(SteamAPI_SteamApps_v008) IFACE(SteamAPI_SteamFriends_v017) IFACE(SteamAPI_SteamInput_v006) IFACE(SteamAPI_SteamMatchmaking_v009) IFACE(SteamAPI_SteamNetworking_v006)
IFACE(SteamAPI_SteamRemoteStorage_v016) IFACE(SteamAPI_SteamUGC_v020) IFACE(SteamAPI_SteamUserStats_v012) IFACE(SteamAPI_SteamUser_v023) IFACE(SteamAPI_SteamUtils_v010)
E bool SteamAPI_ISteamInput_Init(void *s, bool b) { return true; }
E uint64_t SteamAPI_ISteamUser_GetSteamID(void *s) { return ME; }
E int SteamAPI_ISteamUser_GetPlayerSteamLevel(void *s) { return 1; }
E uint32_t SteamAPI_ISteamUtils_GetAppID(void *s) { return 480; }
E const char *SteamAPI_ISteamUtils_GetIPCountry(void *s) { return "TW"; }
E bool SteamAPI_ISteamUtils_IsSteamRunningOnSteamDeck(void *s) { return false; }
E const char *SteamAPI_ISteamApps_GetCurrentGameLanguage(void *s) { return "tchinese"; }
E const char *SteamAPI_ISteamFriends_GetPersonaName(void *s) { return "Tester"; }
E const char *SteamAPI_ISteamFriends_GetFriendPersonaName(void *s, uint64_t id) { static char b[40]; if (id == ME) return "Tester"; snprintf(b, sizeof b, "Rival%d", (int)(id - ME)); return b; }
E bool SteamAPI_ISteamFriends_RequestUserInformation(void *s, uint64_t id, bool n) { return false; }
/* 第二章的 DLC（v0.10.143）：MOCK_DLC 是一個檔，遊戲開著時改它就換：o 買了還沒裝好、i 裝好了、其他是沒買。照 ISteamApps 的說明：BIsDlcInstalled 要擁有而且裝好了 */
static int dlc(uint32_t id) { const char *p = getenv("MOCK_DLC"); FILE *f = p && id == 481 ? fopen(p, "r") : NULL; int c = f ? fgetc(f) : 0; if (f) fclose(f); return c; }
E bool SteamAPI_ISteamApps_BIsDlcInstalled(void *s, uint32_t id) { return dlc(id) == 'i'; }
E bool SteamAPI_ISteamApps_BIsSubscribedApp(void *s, uint32_t id) { int c = dlc(id); return c == 'i' || c == 'o'; }
E void SteamAPI_ISteamFriends_ActivateGameOverlayToStore(void *s, uint32_t id, int flag) { note("shop", "-", (int)id); }
/* 成就 */
static char got[64][64]; static int ng;
E bool SteamAPI_ISteamUserStats_RequestCurrentStats(void *s) { return true; }
E bool SteamAPI_ISteamUserStats_GetAchievement(void *s, const char *n, bool *a) { *a = false; for (int i = 0; i < ng; i++) if (!strcmp(got[i], n)) *a = true; return true; }
E bool SteamAPI_ISteamUserStats_SetAchievement(void *s, const char *n) { if (ng < 64) snprintf(got[ng++], 64, "%s", n); note("ach", n, 1); return true; }
E bool SteamAPI_ISteamUserStats_StoreStats(void *s) { note("store", "-", ng); return true; }
/* 排行榜 */
E uint64_t SteamAPI_ISteamUserStats_FindOrCreateLeaderboard(void *s, const char *n, int sort, int disp) {
  Find r = {0}; int i = 0; while (i < nBoards && strcmp(boards[i].name, n)) i++;
  if (i == nBoards && nBoards < NB) { Board *b = &boards[nBoards++]; snprintf(b->name, 64, "%s", n); note(sort == 1 && disp == 3 ? "board" : "BADboard", n, 0);
    if (!strcmp(n, "CLEAR_EASY")) for (int k = 0; k < 14; k++) { Row *w = &b->row[b->n++]; w->who = ME + 1 + k; w->score = 3600000 + k * 60000; w->nd = 4; w->det[0] = 30 + k; w->det[1] = k == 0; w->det[2] = 0; w->det[3] = 7; } }
  if (i < nBoards) { r.board = 0xABCDEF0000000000ull + i + 1; r.found = 1; } return post(1104, &r, sizeof r); }
static Board *bd(uint64_t h) { int i = (int)(h - 0xABCDEF0000000000ull) - 1; return i >= 0 && i < nBoards ? &boards[i] : NULL; }
E uint64_t SteamAPI_ISteamUserStats_UploadLeaderboardScore(void *s, uint64_t h, int method, int32_t score, const int32_t *d, int nd) {
  Board *b = bd(h); Up r = {0}; if (b) { int i = 0; r.ok = 1; r.board = h; r.score = score; while (i < b->n && b->row[i].who != ME) i++; note("up", b->name, score);
    if (i == b->n || score < b->row[i].score) { if (i < b->n) { memmove(&b->row[i], &b->row[i + 1], (b->n - i - 1) * sizeof(Row)); b->n--; } int k = 0; while (k < b->n && b->row[k].score <= score) k++;
      memmove(&b->row[k + 1], &b->row[k], (b->n - k) * sizeof(Row)); Row w = { ME, score, nd > 8 ? 8 : nd, {0} }; memcpy(w.det, d, w.nd * 4); b->row[k] = w; b->n++; r.changed = 1; r.now = k + 1; } }
  return post(1106, &r, sizeof r); }
E uint64_t SteamAPI_ISteamUserStats_DownloadLeaderboardEntries(void *s, uint64_t h, int req, int a, int z) {
  Board *b = bd(h); int v = nv++ % 64, me = -1; Down r = { h, 1000 + v, 0 }; viewN[v] = 0;
  if (b) { for (int i = 0; i < b->n; i++) if (b->row[i].who == ME) me = i; int from = req == 1 ? me + a : a - 1, to = req == 1 ? me + z : z - 1; if (req != 1 || me >= 0) for (int i = from < 0 ? 0 : from; i <= to && i < b->n; i++) { viewRank[v][viewN[v]] = i + 1; view[v][viewN[v]++] = b->row[i]; } }
  r.n = viewN[v]; return post(1105, &r, sizeof r); }
E bool SteamAPI_ISteamUserStats_GetDownloadedLeaderboardEntry(void *s, uint64_t e, int i, Entry *o, int32_t *d, int max) {
  int v = (int)(e - 1000); if (v < 0 || v > 63 || i >= viewN[v]) return false; Row *w = &view[v][i]; Entry x = { w->who, viewRank[v][i], w->score, w->nd, 0 }; *o = x; for (int k = 0; k < w->nd && k < max; k++) d[k] = w->det[k]; return true; }
/* 非同步的結果：兩條取法，取得到一次 */
E bool SteamAPI_ISteamUtils_IsAPICallCompleted(void *s, uint64_t id, bool *failed) { Call *c = get(id); *failed = false; if (!ready(c) || (mode("frame") && !c->seen)) return false; *failed = mode("fail"); return true; }
E bool SteamAPI_ISteamUtils_GetAPICallResult(void *s, uint64_t id, void *b, int size, int cb, bool *failed) { if (mode("frame")) return false; return take(id, b, size, cb, failed); }
E int SteamAPI_ISteamUtils_GetAPICallFailureReason(void *s, uint64_t id) { return mode("fail") ? 1 : -1; }
E void SteamAPI_ManualDispatch_Init(void) {}
E void SteamAPI_ManualDispatch_RunFrame(int p) { for (int i = 0; i < NC; i++) if (calls[i].used && !calls[i].seen && ready(&calls[i]) && qn < NC) { calls[i].seen = 1; queue[qn++] = calls[i].id; } }
E bool SteamAPI_ManualDispatch_GetNextCallback(int p, Msg *m) { while (qn && !hasCur) { Call *c = get(queue[0]); Done d = { queue[0], c ? c->cb : 0, c ? c->size : 0 }; memmove(queue, queue + 1, --qn * 8); if (!c) continue; cur = d; hasCur = 1; m->user = 1; m->cb = 703; m->param = (uint8_t *)&cur; m->size = sizeof cur; return true; } return false; }
E void SteamAPI_ManualDispatch_FreeLastCallback(int p) { hasCur = 0; }
E bool SteamAPI_ManualDispatch_GetAPICallResult(int p, uint64_t id, void *b, int size, int cb, bool *failed) { return take(id, b, size, cb, failed); }
E void mock_layout(int *o) { o[0] = sizeof(Find); o[1] = sizeof(Down); o[2] = sizeof(Up); o[3] = sizeof(Entry); }
