# The local copy

With a key file, SAIHM keeps an encrypted copy of the memories on the device, so that a search fetches only what is new. Where there is none (with `SAIHM_IDENTITY`), `SAIHM_RECALL_CACHE_PATH` in SAIHM's entry names a file for it.

For no copy at all, the user sets `SAIHM_RECALL_CACHE=0` in the entry of every AI client here with this key, quits them all, and deletes the file that `SAIHM_RECALL_CACHE_PATH` names and the files `recall.*` in `~/.saihm` (or where `SAIHM_HOME` points), nothing else there: the key lies beside them.
