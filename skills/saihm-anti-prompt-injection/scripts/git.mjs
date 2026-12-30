// SPDX-License-Identifier: see LICENSE.txt of this skill
// git.mjs: what the questions beside this file share. It is never started by itself.
// It asks git with the settings off that change an answer, start a program or write something. Two kinds stay on, as with git itself: the
// filters that the settings name (Git LFS), and how a server is reached (an ssh command, a credential helper, insteadOf). It stores only what
// `git fetch` stores, and moves no name but those in refs/remotes. It prints no address of a server, and no value that it takes for a secret.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, delimiter, dirname, isAbsolute, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import util from 'node:util'; // not { parseArgs }: a Node without it must get as far as saying so, and so no file here uses words newer than Node 14

class Stop extends Error { constructor(code, why) { super(why); this.code = code; } }
export const wrong = (why) => { throw new Stop(2, why); }, cannot = (why) => { throw new Stop(3, why); };
export const rows = (text) => text.split('\n').filter(Boolean), zs = (text) => text.split('\0').filter(Boolean);
export const lined = (list) => list.map((x) => `${x}\n`).join(''), uniq = (list) => [...new Set(list)];
export const short = (id) => id.slice(0, 10), plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export let root; let program, busy = ''; // busy: a merge, a rebase or the like that waits for its end
// ---- Starting git
// Of the GIT_ variables only those stay that say how to reach a server: the others can send git to another repository.
const KEEP = /^GIT_(SSH|SSH_COMMAND|SSH_VARIANT|ASKPASS|SSL_\w+|HTTP_\w+|PROXY_\w+|CONFIG\w*|EXEC_PATH|ALLOW_PROTOCOL)$/;
const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_') || KEEP.test(k))),
  LC_ALL: 'C', LANGUAGE: 'C', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0', GIT_LITERAL_PATHSPECS: '1',
  GIT_NO_REPLACE_OBJECTS: '1', GIT_GRAFT_FILE: '/dev/null' }; // git for Windows knows /dev/null too
// Files of a project can be a bare repository with settings of its own: git would take them when it is started in that folder.
const OFF = ['core.hooksPath=/dev/null', 'safe.bareRepository=explicit', 'core.fsmonitor=false', 'core.quotePath=false', 'color.ui=false', 'gc.auto=0',
  'core.precomposeUnicode=true', 'maintenance.auto=false', 'fetch.writeCommitGraph=false', 'i18n.logOutputEncoding=UTF-8', 'diff.renameLimit=1000',
  'diff.suppressBlankEmpty=false', 'diff.indentHeuristic=true']; // these two change the lines of a patch
const WHY = [ // why git failed, in plain words: git's own can hold an address
  [/FETCH_HEAD|not permitted|read-only file system|insufficient permission/i, 'git may not write here (a sandbox?): run this where it may, if the user agrees'],
  [/exists; cannot create|git remote prune/, 'an old branch name here is in the way of a new one there: with the user\'s yes, git remote prune clears it; then run this again'],
  [/dubious ownership/, 'git does not trust the owner of this folder (its safe.directory setting)'],
  [/not a git repository \(or/, 'this folder is in no git repository'], [/work tree/, 'this repository has no working folder'],
  [/use bare repository/, 'this folder is a repository without a working folder: run this from the top folder of the project'],
  [/promisor remote/, 'this clone holds only a part of the files, and the server did not send what is missing'],
  [/not found|no such|does not (exist|appear)/i, 'there is no such repository, or this user may not see it'],
  [/authentication|could not read (user|pass)|denied|\b40[13]\b/i, 'the server refused the sign-in'],
  [/resolve|timed out|connect|unreachable/i, 'the server cannot be reached, or there is no network here']];
const isFile = (f) => { try { return statSync(f).isFile(); } catch { return false; } };
const project = (d) => (existsSync(join(d, '.git')) ? d : d === dirname(d) ? '' : project(dirname(d))); // the folder with .git, here or above
function findGit() { // by its full path, and never from a folder of the project: a program named git or ssh in it is not the user's
  const name = process.platform === 'win32' ? 'git.exe' : 'git', here = project(process.cwd()), top = here && realpathSync.native(here), key = Object.keys(env).find((k) => /^path$/i.test(k)) ?? 'PATH';
  const away = (d) => { let p = d; try { p = realpathSync.native(d); } catch { /* no */ } p = relative(top, p); return !top || p.startsWith('..') || isAbsolute(p); };
  const folders = (env[key] ?? '').split(delimiter).map((d) => d.replace(/^"(.*)"$/, '$1')).filter((d) => isAbsolute(d) && away(d));
  const git = folders.map((d) => join(d, name)).find(isFile);
  env[key] = folders.join(delimiter); // git looks for ssh and the like there too
  if (process.platform !== 'darwin' || git !== '/usr/bin/git') return git ?? cannot('git is not installed, or not in PATH');
  // On a Mac this is a launcher that needs seconds for each start inside an agent's sandbox: take the git behind it.
  const behind = join(String(spawnSync('/usr/bin/xcode-select', ['-p'], { env }).stdout).trim(), 'usr/bin/git');
  return isAbsolute(behind) && isFile(behind) ? behind : git;
}
export function run(args, { input, wait, bytes, at } = {}) { // -> { ok, out, why it failed }; at: another folder of this repository, which has an index of its own
  program = program ?? findGit();
  const go = (timeout) => spawnSync(program, [...OFF.flatMap((s) => ['-c', s]), ...args],
    { cwd: at ?? root, env: at ? { ...env, GIT_INDEX_FILE: undefined } : env, input, timeout, maxBuffer: 2 ** 28, windowsHide: true }), late = (x) => x.error?.code === 'ETIMEDOUT';
  // With input, git can stand still for ever, when Node does not close that input (seen once): 30 seconds, then one more try. That one has no limit, but in a
  // clone that lacks files, where git can be waiting for the server.
  let r = go(input === undefined ? wait : 30000);
  if (input !== undefined && late(r)) {
    const lacks = run(['config', '--get-regexp', '^remote\\..*\\.(promisor|partialclonefilter)$|^extensions\\.partialclone$']).ok;
    if (late(r = go(lacks ? 120000 : undefined))) {
      cannot(`git ${args[0]} gave no answer within 120 seconds, and this clone gets the files that it lacks from its server, which may be silent`);
    }
  }
  let why = WHY.find(([words]) => words.test(String(r.stderr)))?.[1] ?? `git ${args[0]} failed`;
  if (r.error) why = r.error.code === 'ETIMEDOUT' ? `no answer within ${wait / 1000} seconds` : `git ${args[0]} was stopped (${r.error.code})`;
  return { ok: r.status === 0 && !r.error, out: bytes ? r.stdout : String(r.stdout ?? ''), why, err: String(r.stderr ?? '') };
}
export const git = (args, options) => { const r = run(args, options); return r.ok ? r.out : cannot(r.why); };
export function groups(list, limit = 20000, weight = (x) => x.length + 3) { // a command line must not get too long
  const out = []; let sum = Infinity;
  for (const x of list) { if ((sum += weight(x)) > limit) { out.push([]); sum = weight(x); } out.at(-1).push(x); }
  return out;
}
// ---- What is a secret: by its shape, or by its name and a value that looks random (`loose`).
// Of a private key only its lines are hidden: code between two such marks stays in sight. GAP: what stands between two lines. SHORT: a last line.
const PEM = '[A-Z ]{0,30}PRIVATE KEY(?: BLOCK)?-----', GAP = '(?:[\\s+"\'`,#*>|;/.-]|\\\\[nrt]?){0,60}', K = '[A-Za-z0-9+/]';
const HEADER = `${GAP}[A-Za-z][\\w-]{1,30}: [^\\r\\n\\\\"]{0,200}`, SHORT = `=?${K}{1,19}={0,2}(?![\\w+/=])(?=${GAP}(?:-----END|${K}{40}))`;
const KEYLINE = `${GAP}(?:${K}{20,}={0,2}(?![\\w+/=])|${SHORT}|-----END ${PEM}|No newline at end of file)`;
const NAMED = '(?:secret|(?<!publickey)token|passw(?:or)?d|pass(?:code|key)?(?![a-z])|pwd|passphrase|credential|bearer|authorization\\W{1,8}basic'
  + '|saihm_identity|(?:api|access|private|signing|encryption|account|app|auth|client|master)[_-]?key)[\\w.-]{0,40}(?<!(?:key|token|credentials?)[_.-]?ids?|token[_.-]?address)';
// Any other name that ends in "key", such as PAYMENT_KEY, or in auth, creds or pw. Not a key by which something is found, or that everybody may see.
const FINDS = 'pub|public|publishable|site|applicationserver|gpg|pgp|primary|foreign|sort|partition|cache|query|unique|index|idx|natural|bucket|object|s3|row|item|node|element|group|hash|idempotency|dedup(?:e|lication)?|storage|store|session|cookie|param|header|field|setting|config|locale|i18n|translation|message|route|state|feature|flag|hot|short(?:cut)?|registry|dict(?:ionary)?|lookup|join|surrogate';
const KEYED = `(?:keys?(?<!(?:${FINDS})[_. -]?keys?)|(?<![a-z])(?:auth|creds|pw))(?<!\\b(?:\\w{4,5}_PUBLIC|PUBLIC|VITE|REACT_APP|VUE_APP|GATSBY)_\\w{0,40})(?:[_-]?(?:prod|live|test|dev|staging|old|new|hex|b(?:ase)?64|\\d{1,2}))?`;
const END = '[\\\\"\'\\]]{0,4}', QUOTE = '(?:\\\\{0,3}["\'`]){1,3}';
const TAGS = '(?:</\\w{1,20}>\\s{0,40}<\\w{1,20}>|(?:\\s{1,5}[\\w:.-]{1,30}=["\'][^"\'\\n]{0,60}["\']){1,4}\\s{0,3}>)', NEXT = '[\\s,]{1,40}["\']?value["\']?\\s{0,3}[:=]\\s{0,3}';
const IS = '(?:\\s{0,5}(?::=|=>|[:=]|(?<!-)>)\\s{0,5}|\\s{0,5},[ \\t]{0,5}(?=["\'`])|' + TAGS + '|[ \\t]|[\\s,]{1,40}["\']?value["\']?\\s{0,3}[:=]\\s{0,3})\\\\{0,3}["\'`]?';
// Further on in the line: "key for the mails is ...", KEY = process.env.KEY || '...', key = bytes("..."). Not what a call looks up or computes.
const FAR = `(?:[ \\t]\\(?[a-z][\\w-]{0,20}[,)]{0,2}){0,10}(?:[ \\t]?[:=][ \\t]{0,3}|[ \\t]is[ \\t]{1,3})|(?:,[ \\t]{0,40}|(?!\\w)[^"'\`\\n;,]{0,90}(?<!(?:get(?!bytes)|read|fetch|find|load|look|has|delete|remove|select|query|sign|hash|md5|sha\\d{0,3}|verify|digest|pretrained)\\w{0,12}\\([ \\t]{0,3}))${QUOTE}`;
// A password that somebody chose is short: it counts behind a name for passwords only, in quotes or up to the next space, and when it looks like one (`chosen`).
const PASS = '(?:passwor[dt]|passwd|passphrase|kennwort|mot de passe|contrase\\S{1,2}a|(?<![a-z])clave(?![a-z]| (?:prim|for|\\S{1,4}nea))|cl(?:\\xe9|\\xc3\\xa9)(?![a-z]| (?:prim|\\S{1,2}trang))|pre[ _-]?shared[ _-]?key|pwd|(?<![a-z])(?:psk|mdp|pw)(?![\\w-])|requirepass|storepass|keypass|enable secret|identified by|(?:wlan|wi-?fi|netzwerk|wpa\\d?)[ -]?schl\\S{1,2}ssel)', PWORD = `(?:${PASS}|(?<!com|by|tres|sur|over|under)pass(?![a-z])|(?<!existing[_-]?)secret|(?:signing|encryption|cipher|hmac|jwt)[_-]?key)[\\w.-]{0,24}(?<!name|header|field|label|hint|ref|file|path|ur[il]|arn|id|type|selector|policy|param|prompt|title|text|message|error|pattern|length)`;
const SAYS = '(?:[ \\t][^\\s:=,;\"\'`]{1,24}){0,6}(?:[ \\t]?[:=|]|[ \\t](?:is|ist|lautet|est|es)(?:[ \\t](?:now|jetzt|nun|maintenant|ahora))?)[ \\t]{1,3}', LOGIN = '\\b(?:zugang(?:sdaten)?|log-?in|credentials|access)\\b[^\\n"\'`]{0,40}?[ \\t][\\w.@-]{1,40}[ \\t]/[ \\t]|\\blog in\\b[^\\n"\'`]{0,40}?[ \\t][\\w.-]{1,40}@[\\w.-]{1,40}[ \\t]/[ \\t]';
// Keys that show by their first signs what they are, also where no name stands beside them: public formats, as secret scanners know them. %h: a hex digit, %a: a letter or a digit, %w: also _ and -, %u: a UUID
const FIRST = String.raw`AGE-SECRET-KEY-(?:PQ-)?1[0-9A-Z]{58,9999} A(?:BI|CC)A[A-Z2-7]{16} (?<!cache\w{0,8}["']?[\s]{0,3}[:=][\s]{0,3}["']?)key-%h{32} %h{32}-%h{8}-%h{8} dapi%h{32}(?:-\d)? do[opr]_v1_%h{64} LTAI%a{17,21} da2-[a-z0-9]{26} ABSK[A-Za-z0-9+/]{100,300} bedrock-api-key-[\w+/-]{40,4000}
  [\w~.]{3}\dQ~[\w~.-]{31,34} v1\.0-%h{24}-%h{146} cf(?:k|[ua]t)_%a{48} HRKU-AA%w{58} fo1_%w{43} fm[12][ar]?_[\w+/=,-]{60,4000} hv[bs]\.[\w.-]{50,300} %a{14}\.atlasv1\.[\w=-]{60,70} pul-%h{40} sha256~%w{43} tskey-(?:[a-z]{2,20}-)?\w{4,40}-\w{10,60}
  A3-[A-Z0-9]{6}-[A-Z0-9-]{11,13}(?:-[A-Z0-9]{5}){3} ops_eyJ[\w+/-]{200,4000} dp\.(?:ct|pt|st(?:\.%w{2,35})?|sa|scim|audit)\.%a{40,44} ya29\.%w{20,4000} sk\.eyJ%w{30,2000}\.%w{20,100} 00%a{13}![\w.]{80,120} sl\.(?:u\.)?%w{130,4000}
  gl(?:cbt|dt|ffct|ft|imt|agent|oas|ptt|rt|rtr|soat)-[\w.-]{20,300} GR1348941%w{20} AT[AC]TT3[\w+/=-]{60,400} ATBB%a{32} _gitlab_session=[0-9a-z]{32} BBDC-[\w+/@-]{32,60} CCIPAT_%a{22}_%h{40} bkua_[a-z0-9]{40,53} sq(?:[aup]_%h{40}|co_%a{59}|0[a-z]{3}-%w{22,50}) sgp_(?:(?:%h{16}_|local_)?%h{40}|%a{64})
  AKCp%a{68,70} cmVmd%a{59} CLOJARS_%a{60} rubygems_%h{48} API-[A-Z0-9]{26,34} [ps]at\.%w{22}\.%a{24}\.%a{20} pnu_%a{36} PMAK-%h{24}-%h{34} rdme_[a-z0-9]{70} lin_api_%a{40} ntn_\d{11}%a{35} secret_%a{43} fig(?:[dp]|[uo][rh]?)_[\w=-]{38,54}
  pat%a{14}\.%h{64} CFPAT-%w{43} nfp_\w{36} sbp_%a{40} pscale_(?:tkn|oauth|pw)_[\w=.-]{32,64} 4b1d%a{38} NR(?:AK|II|IQ)-%w{25,40} dt0[a-z]\d\d\.%a{8,24}\.%a{64} eyJrIjoi[A-Za-z0-9+/]{60,400} glc_[A-Za-z0-9+/]{32,400} sntryu_%h{64}
  sntrys_eyJ[\w+/=-]{60,500} phx_\w{43,48} rootly_%h{64} gsk_%a{52} xai-%w{70,120} pplx-%a{48} r8_%w{37} fw_%a{20,44} nvapi-%w{60,70} pcsk_%a{5,6}_%a{63} lsv2_(?:pt|sk)_%h{32}_%h{10} wandb_v1_\w{77} apify_api_%a{34,38} aio_%a{28}
  shp(?:at|ss|ca|pa)_%h{32} shippo_(?:live|test)_%h{40} EZ[AT]K%a{54} duffel_(?:test|live)_[\w=-]{43} FLWSECK(?:_TEST)?-[0-9a-z]{12,32}(?:-X)? access-(?:sandbox|development|production)-%u (?<![^\n][+/])EAA[A-Z][\w+=-]{60,400} pat-(?:eu|na)\d-%u \d{15,16}(?:\||%7C)%w{27} SK%h{32} re_%a{8}_%a{24}
  xkeysib-%h{64}-%a{16} [MNO]%w{23,27}\.%w{6}\.%w{27,38} tfp_\w{40,59} webhook\.office\.com/webhookb2/[\w@/-]{80,300} p8e-[a-z0-9]{32} ico-%a{32} fio-u-[\w=-]{64} %a{6}_%a{29}_mmk tk-us-%w{48} sm_[aps]at_%a{16} s-s4t2(?:ud|af)-%h{64} (?:sc|ext|scauth|authress)_[a-z0-9]{5,30}\.[a-z0-9]{4,6}\.acc[_-][a-z0-9-]{10,32}\.[\w+/=-]{30,120}
  sb_secret_%w{30,40} tvly-%w{30,60} fc-%h{32} e2b_%h{40} csk-[a-z0-9]{48} vc[aikpr]_%w{56} rnd_%a{28,36} napi_%a{64} pdl_(?:live|sdbx)_apikey_[a-z0-9]{26}_%a{22}_%a{3} AQ\.Ab8RN6%w{40,60} %h{32}-us\d\d? %u:%h{32,64} jina_%w{60} llx-%a{44,52} BSA%w{24,40} tgp_v1_%w{43}
  rpa_%a{30,46} dtn_%h{64} sk_(?:%a{24,64}|car_%w{20,40}) ddp_%a{36} vtwn_%w{20,80} unkey_%a{20,32} box_%h{64} sig_%a{27,28} cal_live_%h{32} polar_[a-z]{2,4}_%w{20,100} mlsn\.%a{30,100} os_v2_(?:app|org)_[a-z2-7]{103} mdb_sa_sk_%w{40} AIK_(?:CI|SECRET)_%a{20,64} apk_(?:user_)?[A-Za-z0-9+/]{80,180}
  cog_[a-z2-7]{52} configcat-sdk-1/%w{22}/%w{22} AstraCS:[\w:]{20,120} CCDB1_%a{22}_%a{40} csa_%h{30}%a{6} SWM(?:TKN|KEY)-1-[\w+/-]{40,100} essu_%w{60,200} EXO%a{24,30} ion_%a{42} (?:lbx|rma)_%w{43} lip_%w{16,60} mercury_production_[a-z]{3,6}_%a{40,50}_yrucrem mergify_application_key_%w{40,200}
  eyJtaXJv%w{10,64}_%w{20,64} oy2[a-z2-7]{43} nyk_%a{67} api_(?:live|sandbox)(?:_us|_ca)?\.%w{20,80} persona_(?:production|sandbox)_%w{20,80} pina_%w{20,200} prf_(?:cli_)?%w{20,80} ramp_sec_%a{48} samsara_api_%a{26,32} [\w+/]{22}==:%a{32} tss_%w{20,80} tuist_%a{8}(?:-%a{4}){3}-%a{12}_[\w+/=]{8,28}
  ucat_%a{24,32} waka_%w{36,64} wrka(?:[a-z]{2})?-eyJ%w{8,2000}\.%w{16,4000}\.%w{64,1000} xnd_production_%a{56,72} zpka_[a-z0-9]{32}_%h{8} cnvca%w{51} dvc_server_%w{20,40} sgamp_%w{20,128} amp_pat_%h{64}_%h{8} b10_[A-Za-z0-9.]{41} bu_%w{32,64} bb_live_%w{20,64} dag_[a-z0-9-]{1,60}_%w{32,64} signkey-[a-z]{3,6}-%a{24,80} lov_%w{20,64} luma-api-%w{24,64} LLM_\d{1,20}_%w{20,64}
  oc_sk_%h{12}_%w{32} rlwy_(?:acct|wksp)_%a{32,64} key_%h{128} tr_(?:dev|prod|stg|staging|preview|pat)_%a{20,40} ts_live_%w{20,64} hxt[pw]_%h{96} VENICE_[A-Z]{3,12}_KEY_%a{30,64} %u\|%w{40,80} \w[\w:-]{3,120}\|eyJ2%a{40,300}={0,2} eyJVc2VySUQiOi%w{60,160}`
  .replaceAll('%u', '%h{8}(?:-%h{4}){3}-%h{12}').replace(/%[haw]/g, (x) => ({ '%h': '[0-9a-fA-F]', '%a': '[A-Za-z0-9]', '%w': '[\\w-]' })[x]).split(/\s+/).join('|');
const BEGIN = '(?<!\\w(?<!\\\\[nrt]))'; // where a word begins, also right behind a line end or a tab that stands as two signs in a text, as in JSON
let built; // when the first text is read, and not before: an older Node cannot build them, and has to get as far as saying that it is too old
const kinds = () => built || (built = [
  ['private key', new RegExp(`(-----BEGIN ${PEM})(?:${HEADER})*((?:${KEYLINE})*)`, 'g')],
  ['private key', /\bLS0tLS1CRUdJTi(?!BDRVJU|BQVUJ)[A-Za-z0-9+/]{60,}/g], // the same in base64, not a certificate and not a public key
  ['private key', /"d"\s?:\s?"[\w-]{42,}"(?:(?=[^]{0,600}"kty")|(?<="kty"[^]{0,900}))/g], // as JSON (JWK)
  ['private key', /\b(?:MII[\w+/]{4}BADANBgkqhkiG9w0BAQEFAAS|MI[GH][\w+/]AgEAMB[AM]GByqGSM49|MII[\w+/]{3}IBAAKCA[QYg]EA|MHcCAQEEI|MIGkAgEBBD|MC4CAQAwBQYDK2VwBCIEI)[\w+/=\\]{16,}/g], // without its first line: RSA, EC, Ed25519
  ['private key', new RegExp(`(Private-Lines: \\d{1,3})((?:${GAP}${K}{16,64}={0,2})+)`, 'g')], // of PuTTY
  ['AWS key id', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b(?<!EXAMPLE)/g], ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,255}|github_pat_\w{50,255})/g],
  ['GitLab token', /\bglpat-[\w-]{20,255}/g], ['Slack token', /\bxox(?:[abeoprs]|e\.xox[bp])-[\w-]{10,255}|\bxox[cd]-[\w%/+-]{20,500}|hooks\.slack\.com\/(?:services|triggers|workflows)\/[\w/]{20,255}/g],
  ['Stripe key', /\b(?:[sr]k_(?:live|test|prod)|whsec)_[A-Za-z0-9]{16,255}/g], ['AI service key', /\bsk-(?:[a-z]{2,10}-)?[\w-]{24,255}/g],
  ['Google key', /\bAIza[\w-]{35}|\bGOCSPX-[\w-]{20,255}/g], ['npm token', /\bnpm_[A-Za-z0-9]{36}/g], ['PyPI token', /\bpypi-[\w-]{50,255}/g],
  ['SendGrid key', /\bSG\.[\w-]{16,64}\.[\w-]{32,64}/g], ['signed token (JWT)', /\beyJ(?:(?!-eyJ)[\w-]){10,2000}\.eyJ[\w-]{10,4000}\.[\w-]{10,1000}/g],
  ['service token', new RegExp('(?:\\b|bot)\\d{8,10}:AA[\\w-]{33}|\\b(?:(?:hf|api_org)_[A-Za-z0-9]{30,50}|xapp-[\\w-]{20,255}|dckr_[po]at_[\\w-]{20,64}|glsa_\\w{32,60})|discord(?:app)?\\.com/api/webhooks/\\d{5,30}/[\\w-]{30,100}', 'g')],
  ['service token', new RegExp(`(?<=^|[^\\w-]|\\\\[nrt]|\\n-)(?=[\\w.~!|%+/=@:,-]{20})(?<first>${FIRST})(?!\\w)`, 'g')],
  ['SAIHM identity', /\bsaihm-id1[\s>\u203a]{0,6}(?:\.|%2e)[\s>\u203a]{0,6}(?:(?:[\da-f][\s>\u203a]{0,6}){16}(?:\.|%2e)[\s>\u203a]{0,6})?(?:[\w-]{40,4096}|[\w-]{1,39}(?=[\s>\u203a]{1,6}[\w-]{40}))(?:[\s>\u203a]{1,6}[\w-]{20,4096}(?![\w=:-])){0,80}/gi], // also broken over lines: SAIHM reads it like that, too
  ['passphrase of a SAIHM identity, or a license key', // as SAIHM prints it: four groups of five with a digit and a letter among them, also with the dashes of a text program. Five groups are the key of another program, and three of figures alone the number of a Windows
    /(?<![\dA-Za-z](?<!\\[nrt]))(?<![\dA-Z]{5}-)(?!(?:\d{5}-){3})(?=(?:[A-Z\s\u2010-\u2015-]|\xe2\x80[\x90-\x95]){0,22}\d)(?=(?:[\d\s\u2010-\u2015-]|\xe2\x80[\x90-\x95]){0,22}[A-Z])[\dA-HJKMNP-TV-Z]{5}(?:(?:[-\u2010-\u2015]|\xe2\x80[\x90-\x95])\s{0,3}[\dA-HJKMNP-TV-Z]{5}){3}(?!-?[\dA-Za-z])/g],
  ['Wi-Fi key', /(?:schl\S{1,2}ssel|key|passwor[dt]|kennwort)[^\n\d]{0,20}(\d{4}(?:[ -]\d{4}){4})\b/gi], ['password in an address', // not a place for one, such as ${DB_PASS}, and not on this computer
    /:\/\/(?:[^\s/:@'"<>]{0,100}:(?![$*{[]|%\(|%\w+%@|#\{|(?:pass(?:word|wd)?|pwd|secret|tiger|changeme|x{3,}|\.{3})@)[^\s/@'"<>]{3,200}|(?<!\bssh:\/\/)[^\s/:@'"<>$*{}]{20,200}(?!@o\d+\.ingest\.(?:[a-z]{2}\.)?sentry\.))@(?!localhost|127\.|\[?::1|host(?:name)?\b|[\w.-]*example\.)/gi],
  ['random value named secret, token, password or key',
    new RegExp(`${NAMED}${END}${IS}(?<loose>[^\\s"'\`,;(){}<>[\\]]{16,4000})`, 'gi')],
  ['random value named secret, token, password or key', new RegExp(`(?:${NAMED}|${KEYED})${END}(?:${IS}|${FAR})(?=(?<key>[\\w+/=-]{12,512}))\\k<key>(?![.:(])`, 'gi')],
  ['key in a call', new RegExp(`(?:client\\(\\s{0,5}(?:["'\`][^"'\`\\n]{0,120}["'\`]\\s{0,5},\\s{0,5}){0,2}["'\`](?!client-)|\\bAC[\\da-f]{32}["'\`]?\\s{0,3}[,:]\\s{0,3}["'\`]?|(?:\\bWallet|private_?key\\w{0,20}|from_?key)\\(\\s{0,5}["'\`])(?=(?<key>[\\w+/=-]{20,512}))\\k<key>(?![.:(])`, 'gi')],
  ['password by its name', new RegExp(`(?:${PWORD}${END}(?:\\s{0,5}(?::=|=>|[:=]|(?<!-)>)\\s{0,9}|\\s{0,5},[ \\t]{0,9}|${NEXT}|${TAGS})|${PASS}[\\w.-]{0,24}${END}(?!\\w)[^"'\`\\n;,<>]{1,60})\\\\{0,3}["'\`](?<quoted>[^\\s"'\`\\\\]{10,64})(?=\\\\{0,3}["'\`])`, 'gi')],
  ['password by its name', new RegExp(`(?:${PWORD}${END}(?:[ \\t]{0,9}(?:[:=]|(?<!-)>)[ \\t]{0,9}(?:[|>][+-]?[ \\t]{0,9}\\r?\\n[ \\t]{1,40})?|${NEXT}|${TAGS})(?=[^\\s"'\`<>(){}]{10,64}[ \\t]{0,9}(?:$|[\\r\\n#;,"'\`)<]))|${PWORD}=(?=[^\\s"'\`<>(){}]{10,64}[ \\t]{1,5}[\\w./-])|${PASS}[\\w.-]{0,24}${END}(?:${SAYS}|[ \\t]{1,9}(?:\\d[ \\t])?)|${LOGIN})(?<bare>[^\\s"'\`<>(){}]{10,64})(?=[\\s"'\`)<]|$)`, 'gi')],
  // Google gives an app password as four groups of four letters, with blanks that do not break a line, WordPress as six of letters and digits. The words that open a wallet, not those of its manual, where one word stands three times in a row
  ['password by its name', new RegExp(`(?:(?:${PASS}|(?<![a-z])pass)[\\w.-]{0,24}${END}\\s{0,5}[:=]\\s{0,5}|\\.login\\(\\s{0,5}(?:["'][^"'\\n]{0,80}["']|[\\w.]{1,60})\\s{0,5},\\s{0,5})["'\`]?(?<four>[a-z]{4}(?:(?:[ -]|\\xc2?\\xa0)[a-z]{4}){3}|[a-z\\d]{4}(?: [a-z\\d]{4}){5})(?![\\w-]| \\w)`, 'gi')],
  ['words of a wallet', new RegExp(`(?:mnemonic|(?:seed|recovery|backup|secret|wallet)[ _-]?(?:phrase|words?)|(?<=\\.from_?)phrase)\\w{0,20}(?:${END}\\s{0,5}[:=]\\s{0,5}["'\`]?|\\(\\s{0,5}["'\`])(?<phrase>[a-z]{3,8}(?:[ ,]{1,2}[a-z]{3,8}){11,23})(?![\\w-])`, 'gi')],
  // a table of a database: (name, password) values ('mara', '...'); a call with a name and a password
  ['password by its name', new RegExp(`(?:\\binto\\b[^()\\n]{0,200}\\([^()\\n]{0,300}?${PASS}[^()\\n]{0,200}\\)\\s{0,40}values\\s{0,40}\\([^()\\n]{0,300}?|(?:\\b(?:auth(?:\\s?=\\s?)?|username_pw_set|PasswordAuthentication|basicAuth)|\\.(?:login|basic))\\(\\s{0,5}["'][^"'\\n]{0,80}["']\\s{0,5},\\s{0,5}|\\.login\\(\\s{0,5}[\\w.]{1,60}\\s{0,5},\\s{0,5}|\\bjwt\\.(?:sign|verify|encode|decode)\\((?:[^\\n[\\]]|\\[[^\\n[\\]]{0,200}\\]){1,200}?,\\s{0,5}|(?:\\.connect|\\bFTP(?:_TLS)?)\\(\\s{0,5}(?:["'][^"'\\n]{0,80}["']\\s{0,5},\\s{0,5}){2}|\\.set\\(\\s{0,3}(?=["'][^"'\\n]{10,64}["'],\\s{0,5}forKey:\\s{0,3}["'][\\w.-]{0,40}(?:${PASS}|pass|secret|token))|["']--?(?:(?:[a-z]{1,20}-){0,3}(?:pass(?:word|wd)?|pwd|secret|token)|(?:[a-z]{1,20}-){1,3}key)["']\\s{0,3},[\\s+-]{0,20}(?=["'](?![^"'\\s]{1,80}\\.(?:pem|key|crt|cer|p12|json|txt|env|ya?ml)["']))|\\bConvertTo-SecureString\\s{1,5}(?:-String\\s{1,5})?|\\becho\\s{1,5}(?=[^\\n]{1,80}\\|\\s{0,5}sudo\\s{1,5}-S))["'](?<quoted>[^\\s"'\`\\\\]{10,64})(?=["'])`, 'gi')],
  ['password in a command', new RegExp(['(?<![\\w.*:-])[\\w.*-]{1,100}:(?:[56]4\\d\\d|\\*):[a-z_*][\\w.-]{0,60}:[a-z_*][\\w.@-]{0,60}:(?<said>[^\\s"\'\`$:][^\\s"\'\`:]{5,100})(?![:\\w])', '\\bcurl\\b[^\\n]{0,300}?\\s(?:-u|--user)[ =]?["\']?[^\\s:"\'$]{1,60}:(?<said>[^\\s"\'$-][^\\s"\']{5,100})', '\\b(?:mysql(?:dump|admin)?|mariadb)\\b[^\\n]{0,300}?\\s-p["\']?(?<said>(?!(?:[\\d.]+:)?\\d{1,5}(?:-\\d{1,5})?:\\d{1,5}(?:-\\d{1,5})?(?:\\/\\w+)?(?:[\\s"\'`]|$))[^\\s"\'$-][^\\s"\']{5,100})',
    '\\b(?:sshpass|docker[ \\t]login|mongo(?:sh|dump|restore)?|redis-cli|plink|pscp|psftp)\\b[^\\n]{0,300}?\\s(?:-pw?|-a)[ \\t]?["\']?(?<said>(?!(?:[\\d.]+:)?\\d{1,5}(?:-\\d{1,5})?:\\d{1,5}(?:-\\d{1,5})?(?:\\/\\w+)?(?:[\\s"\'`]|$))[^\\s"\'$-][^\\s"\']{5,100})',
    '\\bsecurity[ \\t]{1,5}(?:(?:unlock|create)-keychain|import|add-(?:generic|internet)-password)\\b[^\\n]{0,300}?[ \\t]-[pPw][ \\t]?["\']?(?<said>[^\\s"\'$-][^\\s"\']{5,100})', '\\bopenssl\\b[^\\n]{0,300}?[ \\t]-pass(?:in|out)?[ \\t]{1,5}["\']?pass:(?<said>[^\\s"\'$][^\\s"\']{5,100})', '\\bnet[ \\t]use\\b[^\\n]{0,200}?[ \\t]/user:\\S{1,60}[ \\t]{1,5}(?<said>[^\\s"\'$/%*][^\\s"\']{5,100})', '\\bnet[ \\t]use\\b[^\\n]{0,100}?\\\\\\\\\\S{3,100}[ \\t]{1,5}(?<said>[^\\s"\'$/%*][^\\s"\']{5,100})(?=[ \\t]{1,5}/)', '\\bnet[ \\t]user[ \\t]{1,5}[^\\s/]{1,60}[ \\t]{1,5}(?<said>[^\\s"\'$/%*][^\\s"\']{5,100})', '\\bstats[ \\t]{1,5}auth[ \\t]{1,5}[^\\s:]{1,60}:(?<said>[^\\s"\'$-][^\\s"\']{5,100})', '\\[[\\w-]{1,60}(?:\\.[\\w-]{1,60}){1,5}\\]:\\d{2,5}[ \\t]{1,9}[^\\s:]{1,80}:(?<said>[^\\s"\'$-][^\\s"\']{5,100})', '\\brabbitmqctl\\b[^\\n]{0,60}?(?:add_user|change_password)[ \\t]{1,5}\\S{1,60}[ \\t]{1,5}(?<said>[^\\s"\'$-][^\\s"\']{5,100})', 'jdbc:oracle:thin:[^\\s/@"\']{1,60}/(?<said>[^\\s@"\'$]{5,100})(?=@)', '[?&](?:sig|signature|x-(?:amz|goog)-signature)=(?<said>[\\w%+/=-]{32,512})',
    '\\b(?:mysqli?_connect|new mysqli|new PDO|getConnection|NetworkCredential|UsernamePasswordCredentials|HTTPBasicAuth|WiFi\\.begin)\\(\\s{0,5}(?:["\'][^"\'\\n]{0,120}["\']\\s{0,5},\\s{0,5}){1,2}["\'](?<said>[^"\'\\s]{6,100})(?=["\'])'].join('|'), 'gi')]].map(([kind, shape]) => [kind, new RegExp(shape.source.replace(/(?<=^|\||\(|\(\?:)\\b/g, () => BEGIN), shape.flags)]));
const MADE_UP = /0123456789|1234567890|9876543210|abcdefgh|ABCDEFGH|EXAMPLE(?:KEY)?$|^(?:0x)?(?:[0-9A-F]{16}|[0-9A-F]{40})$/; // for a test or a manual, or the id of a GPG key
// The 200 pairs of letters that stand beside each other most often in words, in code and in language. Drawn letters have few of them, and so have letters typed at random.
const PAIRS = new Set('ab ac ad ag ai al am an ap ar as at au ba be bi bl bo bu ca ce ch ci ck cl cm co cr ct cu da dd de di do dr ds ea ec ed ee ef eg el em en ep eq er es et ev ew ex ey fa fe ff fi fl fo fr fu ga ge gi gn gr ha he hi ho ia ib ic id ie if ig il im in io ip ir is it iv iz ke la le li ll lo ls lt lu ly ma me mi mo mp ms na nc nd ne nf ng ni no ns nt nu ob oc od of og oi ok ol om on oo op or os ot ou ov ow pa pe ph pi pl po pp pr pt pu qu ra rc rd re ri rl rm rn ro rr rs rt ru ry sa sc se sh si sk sl so sp ss st su ta tc te th ti tl to tr ts tt tu ty ub ue ui ul um un up ur us ut va ve vi we xt yp ze'.split(' '));
const MANUAL = /pa(ss|55)w|secret|kennwort|example|beispiel|change.?me|dummy|your|xxx/i; // what manuals write in place of a password
function pairs(text) { // -> how many pairs of letters it has, and how many of them are rare ones
  let all = 0, rare = 0; const low = text.toLowerCase();
  for (let i = 1; i < low.length; i++) { const two = low.slice(i - 1, i + 1); if (/^[a-z]{2}$/.test(two)) { all++; if (!PAIRS.has(two)) rare++; } }
  return [all, rare];
}
function odd(value) { // no words: of eight pairs of letters or more, most are rare ones. A password without a digit shows itself by that, and so does a key that looks like a path: of a path the longest part counts
  const part = value.split('/').reduce((a, b) => (b.length > a.length ? b : a)), low = part.toLowerCase(), [all, rare] = pairs(part);
  if (/[^\x20-\x7e]/.test(value) || MANUAL.test(low) || part.match(/[a-z]{10,}|[A-Z]{10,}/g)?.every((run) => [...run].every((c, i) => !i || run[i - 1] < c))) return false; // a word of another language, mysecretpassword, and the letters of an alphabet in their order
  if (/^(?=.*[a-z])(?=.*[A-Z])[\w+=]{10,}$/.test(part) && (part !== value || !/[^a-z]/i.test(part)) && pieces(part) > part.length / 2.5) return true;
  return all > 7 && rare > all * (/^[a-z]{16}$/.test(value) ? 0.34 : 0.5) && new Set(low).size > 5; // 16 small letters: an app password of Google. Not one letter again and again
}
const NAME = /^_{0,2}[A-Z][A-Z\d]*(?:_[A-Z\d]+)+$/, PART = /^(?:[a-z]{1,14}\d{0,3}[a-z]{0,10}|\d{1,4}[a-z]{0,2})$/i; // a constant; a word with one number at most
const names = (value) => { const parts = value.replace(/^_{1,2}(?=[a-z\d])/i, '').split(/[-_.:/]+/); return parts.length > 1 && parts.every((p) => PART.test(p)) && !odd(value); }; // such words with separators: output_cost_above_272k, EuroBERT/EuroBERT-210m
const STRONG = /secret|passw|credential|(?:api|access|private|signing|encryption|account|app|auth|client|master)[_-]?key/i, named = (value, name) => !STRONG.test(name) && (/^0x[\da-f]{40}$/i.test(value) || (/[a-z]/.test(value) && names(value))); // behind token or an unusual name words are no secret, nor is the address of a wallet or a contract; behind "api key" they can be
function random(value) { // letters and digits, well mixed, or letters that make no words; not an address, a path, a variable or plain words
  const strange = odd(value); if (MADE_UP.test(value) || /^([a-z][\w+.-]*:\/\/|~\/|[$%]\w|[a-z]:\\)/i.test(value) || NAME.test(value) || (!strange && /^\.{0,2}\/|^(([a-z]+\d?|\d{1,4})[-_.:/])*[a-z]*[-_.]?v?\d{0,4}$/i.test(value))) return false;
  const times = {}; for (const c of value) times[c] = (times[c] ?? 0) + 1;
  const bits = -Object.values(times).reduce((sum, n) => sum + (n / value.length) * Math.log2(n / value.length), 0);
  return /[a-z]/i.test(value) && (strange || /\d/.test(value)) && bits >= 2.8;
}
const pieces = (word) => word.match(/[A-Z]?[a-z]+|[A-Z]+|\d+/g)?.length ?? 0;
function mixed(value, loud) { // a word of a machine: its words and numbers have fewer than four signs on average. Not a public key, a path or a name of a cache; a UUID only for a loud name, such as MAIL_KEY
  const word = value.replace(/[^a-z0-9]/gi, '');
  return random(value) && pieces(word) >= word.length / (word.length < 18 ? 1.9 : 4) && (loud || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) && !/^([Ll]inux-|macOS-|[Ww]indows-|AAAA[BCE]|MII[BC]I|MIGf|MFkw|MHYw|MCow)/.test(value) && (odd(value) || !/^[a-z]{3,}([-_][a-z\d]+)*\//.test(value));
}
const RULE = /^[@.#][\w./-]+$|^\w+\?\.\w|&&|\|\||\{\{|\\u[\da-f]{4}|\(\?|^[a-z][\w+.-]*:\/\/|^arn:|^os\.environ\b|^\d{4}-\d\d-\d\dT|^([a-z_]+([:=][\w.]+)?[|,])+[a-z_]+([:=][\w.]+)?$/i; // what stands in code and settings in place of a value: a selector, a condition, an address, a date, a rule for passwords
const PATH = /^\.{0,2}\/|[\w.]\/\w/, DUMMY = /^[$%<{]|[$#%]\{|:\/\/|\*{3}|^\d{4}-\d\d-\d\d|^0?12345\d*$|\\x[\da-f]{2}/i, CODE = /==|=>|->|::|^[!*&+-]?[a-z_$][\w$]*(?:[.[(]|\?.|(?<!\d{4})\?$)|^[!*&]\w+$|^0x[\da-f]+$|^(?:Big)?(?:Ui|I)nt\d+\w*$/i;
const plain = (value) => /^[\w./-]+$/.test(value) && !odd(value) && !/\d{4}|(?<![a-z\d])(?!v\d)[a-z](?![a-z])/.test(value) && value.match(/[A-Z][a-z]{3}/g)?.length > 1; // a class or a model: at least two words with a capital, no longer number, no letter alone
function chosen(value, bare) { // letters and digits, many digits, or letters that make no words; not a reference, a rule for passwords, a date, a dummy, the name of a constant, or code
  const word = value.replace(/[,;.]+$/, '');
  const strange = odd(word) || (!/[^\x20-\x7e]/.test(word) && /[a-z]/.test(word) && /[A-Z]/.test(word) && (word.match(/[A-Z]?[a-z]+|[A-Z]+|\d+|[!@#%^&*+=?~]/g)?.length ?? 0) > word.length / 2.2); // or letters with signs among them
  return word.length >= 10 && (strange || (/\d/.test(word) && (/[a-z]/i.test(word) || /^\d{16,}$/.test(word)) && !PATH.test(word))) && !MADE_UP.test(word) && !RULE.test(word) && !DUMMY.test(word) && !MANUAL.test(word) && !NAME.test(word) && !(bare && CODE.test(word));
}
// A table with a column for passwords, in Markdown or CSV: [value, where it stands]. Its head holds plain names only, and each row below it, up to 500, has as many cells.
const WORD = new RegExp(`${PASS}|pass|pw`, 'i'), CELLS = /^[\w \t."*/äöüßÄÖÜ\x80-\xff-]*\r?$/i, HEAD = new RegExp(`^[\\s"*]*(?:${PASS}|pass|pw)[\\s"*]*$`, 'i');
export function* columns(text) { // one way through the lines, so that a long table costs no more than its lines
  const open = new Map(); let at = 0, n = 0; if (!WORD.test(text)) return; // open: a separator -> the cells of a row, and each column for passwords with its last line
  for (const line of text.split('\n')) {
    for (const [sep, t] of open) {
      const cells = line.split(sep); if (cells.length !== t.width) { open.delete(sep); continue; }
      for (const [c, last] of t.cols) if (n <= last) { const cell = cells[c], word = cell.trim().replace(/^["'`]|["'`]$/g, ''); if (!/\s/.test(word) && chosen(word)) yield [word, at + cells.slice(0, c).join(sep).length + (c ? 1 : 0) + cell.indexOf(word)]; }
    }
    if (WORD.test(line)) {
      const sep = /[|;,]/.exec(line)?.[0] ?? '\t', head = line.split(sep), cols = head.length > 1 && CELLS.test(head.join('')) ? head.flatMap((c, i) => (HEAD.test(c) ? [i] : [])) : [];
      if (cols.length) { const t = open.get(sep) ?? { width: head.length, cols: new Map() }; for (const c of cols) t.cols.set(c, n + 500); open.set(sep, t); }
    }
    at += line.length + 1; n++;
  }
}
// A name in small letters that only begins like a key: behind its first words it goes on in words (tss_ecdsa_secp256k1_keygen_round1). Not when it holds a long hex number
const spelled = (value) => { const rest = value.replace(/^[a-z]+([_-][a-z]+)*[_-]/i, ''), [all, rare] = pairs(rest); return !(/[a-z]/.test(rest) && /[A-Z]/.test(rest)) && all > 9 && rare < all * 0.3 && !/[\da-f]{20}/i.test(value); };
// Letters alone behind a name that says what stands there: secretName, password_field
const LABEL = /(?:name|header|field|input|label|hint|ref|file|path|store|provider|type)[\\"'\]]{0,4}[\s:=>("'`]*$/i, label = (value, name) => !/\d/.test(value) && LABEL.test(name);
const counts = ({ first, key, loose, quoted, bare, said, four, phrase }, name) => (first ? random(first) && !spelled(first) : four ? random(four.replace(/[^a-z\d]/gi, '')) : phrase ? !/\b([a-z]+)[ ,]+\1[ ,]+\1\b|^(?:[a-z]+[ ,]+){0,11}(?:the|and|these|them|your|are|for|with|down|words)\b/i.test(phrase) : key ? mixed(key, /^[A-Z_]+[^a-zA-Z_]/.test(name)) && !named(key, name) : loose ? random(loose) && !RULE.test(loose) && !plain(loose) && !named(loose, name) && !label(loose, name) : said ? (/[\d\W]/.test(said) || odd(said)) && !DUMMY.test(said) && !MANUAL.test(said) && (odd(said) || !PATH.test(said)) : chosen(quoted ?? bare, bare) && !label(quoted ?? bare, name));
// What every page of an app may show: the anon key of Supabase, whose middle part says so, and the public keys of Stripe, Clerk, Mapbox, Langfuse, PostHog and RevenueCat (pk_ alone is none: Klaviyo and ClickUp begin their secret ones so). The first is taken out before the search, sign for sign, so that a secret beside it is still seen
const PUBLIC = /^(?:pk_(?:live|test)_|pk\.eyJ|pk-lf-|phc_|sb_publishable_|(?:appl|goog)_)/, ANON = new RegExp(`${BEGIN}eyJ(?:(?!-eyJ)[\\w-]){10,2000}\\.(eyJ[\\w-]{10,4000})\\.[\\w-]{10,1000}`, 'g');
const without = (text) => (text.includes('eyJ') ? text.replace(ANON, (all, middle) => { try { const says = JSON.parse(Buffer.from(middle, 'base64url')); return says.role === 'anon' && (says.iss === undefined ? says.exp - says.iat > 1e8 /* its first projects: ten years, and a guest of another app stays for hours */ : /^supabase(?:-demo)?$/.test(says.iss)) && Object.keys(says).every((k) => ['iss', 'ref', 'role', 'iat', 'exp'].includes(k)) ? '.'.repeat(all.length) : all; } catch { return all; } }) : text);
// Words and numbers behind sk-: the folder C:\repos\tsk-1234-fix-the-login, or a branch of a team called SK. Elsewhere somebody can have made a key of words. Measured: of 220,000 drawn keys of eleven kinds it took one for words
const SPOKEN = /^sk-(?:(?:[a-z]{1,30}\d{0,4}[a-z]{0,3}|\d{1,14}[a-z]{0,2})[-_])+(?:[a-z]{1,30}\d{0,4}[a-z]{0,3}|\d{1,14}[a-z]{0,2})$/i;
export function secrets(text, name = false) { // -> [{ kind, value, line, loose }]; name: the text is a name of a file or a branch
  const seenText = without(text);
  const found = [], sure = [], seen = new Set(), call = (end, value) => /^[([]/.test(text[end] ?? '') && !/["'`]/.test(text[end - value.length - 1]);
  for (const [kind, shape] of kinds()) for (let m = (shape.lastIndex = 0, shape.exec(seenText)); m; m = shape.exec(seenText)) {
    let value = m.groups ? Object.values(m.groups).find(Boolean) : m[0] === m[1] + m[2] ? m[0] : m[2] || m[1] || m[0], end = m.index + m[0].length; const at = m.index; // of a key with headers: the lines below them
    if (m.groups && (PUBLIC.test(value) || !counts(m.groups, m[0].slice(0, -value.length)) || call(end, value) || seen.has(end - value.length) || sure.some((f) => f.at < end && f.end > at))) { if (/["'`\\]/.test(text[end] ?? '')) shape.lastIndex = Math.max(at + 1, end - value.length); continue; } // found already, by its shape or another name; or no secret: words in quotes can be the next name
    if (m.groups) { seen.add(end - value.length); value = text.slice(end - value.length, end); while (value.length > 500 && /[\w+/=-]/.test(text[end] ?? '')) value += text[end++]; } // the whole of a very long one
    if ((name || /\\[nrt]/.test(seenText.slice(Math.max(0, at - 2), at))) && SPOKEN.test(value)) continue;
    const f = { kind, value, loose: !!m.groups && !m.groups.first, at, end }; found.push(f); if (!f.loose) sure.push(f);
  }
  for (const [value, at] of columns(text)) if (!found.some((f) => f.at < at + value.length && f.end > at)) found.push({ kind: 'password in a table', value, loose: true, at, end: at + value.length });
  let line = 1, from = 0;
  for (const f of found.sort((a, b) => a.at - b.at)) { line += text.slice(from, f.at).split('\n').length - 1; from = f.at; f.line = line; }
  return found;
}
const shut = new Set(); // values that stand in names: hidden wherever the answer repeats them
export function keysIn(names) { // -> [value, kind, name]: the keys in names of files, branches and tags. wget keeps ?token=... in a name; each of those is read by itself, so that two names make no pair
  const plain = names.map((n) => n.replace(/[\r\n]+/g, ' ')), at = (n, loose) => secrets(n, true).filter((h) => h.loose === loose || !loose && !h.loose);
  const sure = at(lined(plain), false).map((h) => [h.value, h.kind, plain[h.line - 1]]), odd = plain.filter((n) => n.includes('=')).flatMap((n) => at(n, true).map((h) => [h.value, h.kind, n]));
  const hits = [...new Map([...sure, ...odd].map((h) => [h[0], h])).values()]; for (const [value] of hits) shut.add(value); return hits;
}
export const mask = (text, loose = true, name = false) => [...new Map(secrets(text, name).filter((f) => loose || !f.loose).map((f) => [f.value, f])).values()].sort((a, b) => b.value.length - a.value.length) // each value once
  .reduce((t, f) => t.replaceAll(f.value, `[hidden: ${f.kind}]`), text);
export const quoted = (text) => { // it cannot end its own quotes
  const words = mask(text).replaceAll('"', "'"); return `"${words.length > 72 ? `${words.slice(0, 70)}...` : words}"`;
};
// ---- Files that are private by their name: a secret one is a finding, the others are a question. An example file is neither.
const COPY = /( - copy| copy)( \d+| \(\d+\))?| ?\(\d+\)|~|[._-](bak|backup|old|orig|save|copy|tmp|sw[op])([._-]?\d[\d._-]*)?$/gi; // a copy
const SECRET = [['environment file', /^(\.env(\d+|[^a-z0-9].*)?|.+\.env|\.envrc|env\.(local|live|(prod|dev|stag)\w*))$/i],
  ['environment file', /(^|\/)\.envs\//], ['credentials file', /(^|\/)\.(aws|docker|kube)\/config(\.json)?$/],
  ['key file', /^(id_(rsa|dsa|ecdsa|ed25519)(_sk)?|.+\.(pem|key|p8|p12|pfx|jks|keystore|kdbx?|ppk|ovpn))$/i],
  ['credentials file', /^(\.(npmrc|pypirc|netrc|pgpass|my\.cnf|htpasswd|dockercfg|git-credentials|s3cfg|boto|dev\.vars)|_netrc|kubeconfig(\.\w+)?)$/i],
  ['credentials file', /^(.+\.tfvars(\.json)?|.+\.tfstate(\..+)?|\.?vault[._-]?(pass\w*|token)(\.txt)?|passwords?\.(txt|docx?|xlsx?|csv))$/i],
  ['sign-in of a browser', /(^|\/)\.auth\/.+\.json$|(^|\/)storage[._-]?state[^/]*\.json$/i], ['credentials file', /^(credentials|secrets?\.\w+|.*(credential|client.?secret|service.?account).*\.(json|ya?ml|toml|ini|csv|txt|cfg|conf))$/i]];
const ASK = [['data', /\.(csv|tsv|xlsx?|ods|parquet|avro|jsonl|ndjson|sqlite3?|db3?|mdb|accdb|rdb|mbox|pst|eml|vcf)$/i],
  ['dump', /(dump|backup).*\.sql$|\.(du?mp|bak|hprof|sql\.\w+)$/i], ['log', /\.(log(\.\d+)?|har)$/i], ['archive', /\.(zip|tar|t?gz|t?bz2?|xz|zst|7z|rar)$/i]];
export function privacy(e) { // -> { kind, secret } or undefined; of a renamed file both names count, and what an earlier commit called it (`was`)
  for (const path of [e.path, ...e.old.map((x) => x.path), ...(e.was ? [e.was] : [])]) {
    const name = basename(path), names = [name, name.replace(COPY, ''), path], kind = (list) => list.find(([, x]) => names.some((n) => x.test(n)))?.[0];
    const secret = kind(SECRET);
    if (!/(^|[._-])(example|sample|template|dist)([._-]|$)/i.test(name) && (secret ?? kind(ASK))) return { kind: secret ?? kind(ASK), secret: !!secret };
  }
}
// ---- Reading the repository
export const covers = (path, file) => path === '' || file === path || file.startsWith(`${path}/`);
export function clean(path) { // -> from the repository's top folder, as git writes it; '' is the whole repository
  // Windows writes backslashes; on a Mac git keeps letters such as "ö" in one part, while other programs write them in two.
  const same = (p) => (process.platform === 'win32' ? p.replaceAll('\\', '/') : process.platform === 'darwin' ? p.normalize('NFC') : p);
  let p = same(path); if (isAbsolute(p)) try { p = same(relative(same(realpathSync.native(root)), same(realpathSync.native(p)))); } catch { p = '..'; }
  p = posix.normalize(p || '.').replace(/\/$/, '');
  if (/^\.\.(\/|$)|[\0-\x1f]/.test(p) || isAbsolute(p)) wrong(`${path} is no path from the top folder of this repository`);
  return p === '.' ? '' : p;
}
export const peel = (name) => { const r = run(['rev-parse', '--verify', '--quiet', `${name}^{commit}`]); return r.ok ? r.out.trim() : ''; };
export function commitOf(name, quiet) { // a branch, a tag or an id: never a guess between two
  if (name.startsWith('-')) wrong(`${name} is no commit, branch or tag`);
  const none = () => (quiet ? '' : cannot(`${name} is no commit, branch or tag that this clone knows`));
  if (/^[0-9a-f]{40}([0-9a-f]{24})?$/i.test(name)) { // a full id is never a name: a tag can be called like the id of another commit
    const id = contents([name])[0]; return (id?.startsWith(name.toLowerCase()) && peel(id)) || none();
  }
  const refs = ['heads', 'tags', 'remotes'].map((k) => `refs/${k}/${name}`).map((r) => [r, peel(r)]).filter(([, id]) => id);
  if (uniq(refs.map(([, id]) => id)).length > 1) wrong(`${name} can mean ${refs.map(([r]) => r).join(' or ')}: give the full name`);
  const like = refs.length && /^[0-9a-f]{7,39}$/i.test(name) ? rows(git(['rev-parse', `--disambiguate=${name}`])).map(peel).filter(Boolean) : []; // short ids
  if (like.some((id) => id !== refs[0][1])) wrong(`${name} can mean ${refs[0][0]} or a commit whose id begins like that: give the full name or the full id`);
  return refs[0]?.[1] || peel(name) || none();
}
export const between = (from, not) => rows(git(['rev-list', '--reverse', '--topo-order', from, `^${not}`])); // the commits that `not` lacks
export const isIn = (commit, tip) => run(['merge-base', '--is-ancestor', commit, tip]).ok;
export const emptyTree = () => git(['hash-object', '-t', 'tree', '--stdin'], { input: '' }).trim();
export function diff([command, ...args], input) { // -> [{ commit, status, mode, id, path, old }]: `old` holds { mode, id, path } for each parent
  const t = git([command, '-r', '-z', '--raw', '--no-abbrev', '--ignore-submodules=none', ...args], { input }).split('\0'), list = [];
  for (let i = 0, commit; i < t.length; i++) {
    const n = /^:*/.exec(t[i])[0].length; // as many colons as parents
    if (!n) { commit = t[i].trim() || commit; continue; }
    const f = t[i].slice(n).split(' '), letters = f[2 * n + 2]; // the modes of the parents and of the file, the ids in that order, the letters
    const paths = t.slice(i + 1, i + 1 + (n > 1 ? n + 1 : /[RC]/.test(letters) ? 2 : 1)), path = paths.at(-1);
    const old = Array.from({ length: n }, (_, k) => ({ mode: f[k], id: f[n + 1 + k], path: paths.length > 1 ? paths[k] : path }));
    list.push({ commit, status: letters !== 'U' && f[n] === '000000' ? 'D' : letters[0], mode: f[n], id: f[2 * n + 1], path, old });
    i += paths.length;
  }
  return list;
}
const EACH = ['diff-tree', '--stdin', '--root', '-c', '-M', '--combined-all-paths']; // of a merge: what no parent had
export const byCommit = (commits) => followed(commits.length ? diff(EACH, lined(commits)) : []);
export function followed(list, seen = list) { // a private file stays private under the name that a later commit gives it, also in `seen`: other views of the same files
  const was = new Map(); for (const e of list) for (const { path } of e.old) if (path !== e.path && (was.has(path) || privacy({ path, old: [] }))) was.set(e.path, was.get(path) ?? path);
  for (const e of was.size ? seen : []) if (was.has(e.path)) e.was = was.get(e.path);
  return list;
}
export function contents(specs) { // the id of each `<commit>:<path>`, or null
  if (specs.some((s) => s.includes('\n'))) cannot('a file has a line break in its name');
  return rows(git(['cat-file', '--batch-check'], { input: lined(specs) })).map((l) => (/ (missing|ambiguous)$/.test(l) ? null : l.split(' ')[0]));
}
export function status(all) { // -> [{ status, path }] of the files that are not as in the last commit; files that git ignores stay out
  const r = run(['status', '--porcelain=v2', '-z', '--untracked-files=all', '--no-renames', '--ignore-submodules=none']); if (!r.ok) cannot(r.why);
  const shut = all && /^warning: could not open directory '(.*?)\/?': /m.exec(r.err)?.[1]; if (shut) cannot(`git could not look into the folder ${shut}`); // it only warns
  return zs(r.out).map((x) => {
    if (x[0] === '?') return { status: '?', path: x.slice(2), old: [] };
    const conflict = x[0] === 'u', letters = x.slice(2, 4), path = x.split(' ').slice(conflict ? 10 : 8).join(' ');
    return { status: conflict ? 'U' : /D/.test(letters) ? 'D' : /A/.test(letters) ? 'A' : 'M', path, old: [] };
  });
}
// The text of a file, byte by byte, or null when it is binary. wide: Windows PowerShell writes UTF-16, told by its first two bytes, and that is given as it would stand in UTF-8, like all the others.
export function textOf(body, wide) {
  const mark = wide && body.length > 1 ? body.readUInt16BE(0) : 0, two = (mark === 0xfffe || mark === 0xfeff) && Buffer.from(body.subarray(2, body.length - (body.length % 2)));
  const all = two ? Buffer.from((mark === 0xfeff ? two.swap16() : two).toString('utf16le')) : body; return all.subarray(0, 8000).includes(0) ? null : all.toString('latin1');
}
export function read(ids, use, most = 5e6, wide) { // calls use(id, its text, or null and why it was not read) for each stored file or message; most: bytes; wide: also what is in UTF-16
  const sizes = ids.length ? rows(git(['cat-file', '--batch-check=%(objectsize)'], { input: lined(ids) })).map(Number) : [];
  const size = new Map(ids.map((id, i) => [id, sizes[i]])), fits = (id) => size.get(id) <= most; // NaN: not in this clone
  for (const id of ids) if (!fits(id)) use(id, null, size.get(id) ? `over ${most / 1e6} MB` : 'not in this clone');
  for (const group of groups(ids.filter(fits), 5e7, (id) => size.get(id))) {
    const out = git(['cat-file', '--batch'], { input: lined(group), bytes: true });
    for (let at = 0; at < out.length;) { // `<id> <type> <size>`, a new line, the bytes, a new line
      const start = out.indexOf(10, at) + 1, [id, , n] = out.toString('latin1', at, start - 1).split(' '), body = out.subarray(start, start + Number(n));
      const text = textOf(body, wide); use(id, text, text === null ? 'binary' : '');
      at = start + Number(n) + 1;
    }
  }
}
// ---- Asking a server: only the name that it has here is ever printed
const WAIT = 100000, FETCH = ['fetch', '--quiet', '--no-tags', '--no-prune', '--no-recurse-submodules'], ONLY = [...FETCH, '--refmap='];
const net = (args, name) => { const r = run(args, { wait: WAIT }); return r.ok ? r.out : cannot(`${name}: ${r.why}`); };
export const remotes = () => rows(git(['remote']));
const known = (name) => (remotes().includes(name) ? name : wrong('name the server as `git remote` lists it, never by its address'));
export const bare = (branch, remote) => (branch.startsWith(`${remote}/`) ? branch.slice(remote.length + 1) : branch);
const asked = (at, name, how, only) => rows(net(['ls-remote', ...how, '--', at, ...only], name)).map((l) => l.split('\t').reverse()); // [name, id]
const refsOf = (at, name, only = []) => new Map(asked(at, name, only.length ? [] : ['--heads', '--tags'], only)); // what the server has now: name -> id
export const fetch = (at, name, refs) => net([...ONLY, '--', at, ...refs], name); // gets the commits, moves no branch name here
export const shallow = () => git(['rev-parse', '--is-shallow-repository']).trim() === 'true'; // a clone with a part of the history
export const edge = () => (shallow() ? rows(readFileSync(resolve(root, git(['rev-parse', '--git-path', 'shallow']).trim()), 'utf8')) : []);
export function deepen() { // gets the rest of the history. The settings can send the branches of a server to the names of branches here: never those
  for (const r of remotes()) {
    const own = rows(run(['config', '--get-all', `remote.${r}.fetch`]).out).filter((s) => s.includes(':refs/remotes/'));
    for (const refs of [own, [`+refs/heads/*:refs/remotes/${r}/*`]]) // the second: the branch of this clone is gone from the server
      if (refs.length && shallow()) run([...ONLY, '--unshallow', '--', r, ...refs], { wait: WAIT });
  }
  if (shallow()) cannot('this clone is shallow, and the rest of its history could not be fetched');
}
export function whole(list) { // commits, none of them cut off from its parents: such a one looks as if it brought every file
  const commits = list(), ends = edge(); if (commits.some((c) => ends.includes(c))) { deepen(); return list(); } return commits;
}
const asRefs = (kinds, name) => kinds.map((k) => k.replace('*', () => name)); // a function: `$$` and `$&` in a name would be read as signs of replace
export const onServer = (remote, name, kinds) => refsOf(known(remote), remote, asRefs(kinds, name)).size > 0;
export function live(remote, name, kinds) { // the commit that a name stands for on the server now
  const refs = asRefs(kinds, name), has = refsOf(known(remote), remote, refs), hit = refs.filter((r) => has.has(r));
  if (hit.length !== 1) (hit.length ? wrong : cannot)(`${remote} has ${hit.join(' and ') || `no ${name}`}${hit.length ? ': give the full name' : ''}`);
  fetch(remote, remote, [hit[0]]);
  return peel(has.get(hit[0])) || cannot(`${name} moved on ${remote} while it was read: run this again`);
}
export function byId(remote, id) { // a commit that this clone may lack: some servers also give those of deleted branches, or from before a forced push
  known(remote); if (!commitOf(id, true) && /^[0-9a-f]{40,64}$/.test(id)) try { fetch(remote, remote, [id]); } catch { /* this one does not */ }
  return commitOf(id, true);
}
export function fetchAll() { // every branch of every server -> what could not be asked, and the branches that exist there now
  const failed = [], there = new Set();
  for (const r of remotes()) try {
    for (const ref of refsOf(r, r).keys()) there.add(ref.replace('refs/heads/', () => `refs/remotes/${r}/`));
    fetch(r, r, [`+refs/heads/*:refs/remotes/${r}/*`]);
  } catch (e) { if (!(e instanceof Stop)) throw e; failed.push(e.message); // not asked: the names that this clone remembers still count
    rows(git(['for-each-ref', '--format=%(refname)', `refs/remotes/${r}`])).forEach((ref) => there.add(ref)); }
  if (!failed.length && shallow()) deepen();
  return { failed, there };
}
// -> { commits, tags: [[name, id]], server, has: what the server has now, refs: [{ ref, from, to, name, id, tip, goes, stops }], stop: why no push can be made
// yet }, or { none: why }. A branch that the server has gets only facts: was, its commit there, and lost and mine, what only the one side has.
// Whose work a commit is and what was meant, the user knows, and no program can.
export function toPush(server, names) {
  known(server); if (!names.length) wrong('name each branch or tag that goes out');
  const refs = names.map(target), at = rows(git(['remote', 'get-url', '--push', '--all', '--', server]));
  if (at.length > 1) cannot(`${server} sends to ${at.length} servers at once: give each a name of its own (git remote add) and ask for each`);
  const to = exactly(at[0]), has = standing(to, server), there = [...has.values()], tags = [];
  for (const x of refs) {
    const was = has.get(x.to), name = x.name = x.to.replace(/^refs\/(heads|tags)\//, '');
    if (was === x.id) continue; // already there
    if (!was) {
      const beside = [...has.keys()].find((ref) => ref.startsWith(`${x.to}/`) || x.to.startsWith(`${ref}/`))?.replace(/^refs\/\w+\//, '');
      x.goes = beside ? 'refused there, choose another name' : 'new there'; if (beside) x.stops = `${server} has ${beside}, and ${name} cannot stand beside it`;
    }
    else if (x.to.startsWith('refs/tags/')) {
      Object.assign(x, { goes: 'another tag has this name there: a plain push is refused, choose another name', stops: `${name} is another tag there` });
    } else {
      whole(() => rows(git(['rev-list', `${was}...${x.tip}`]))); // in a cut history each side would look longer
      const lost = lacking([was], [x.tip]), mine = lacking([x.tip], [was]); Object.assign(x, { was, lost, mine });
      if (!mine.length) continue; // nothing stands only here
      x.goes = `${lost.length ? 'gone apart from' : 'follows'} ${short(was)}`;
      if (lost.length) x.stops = `${x.from} here and ${name === x.from ? '' : `${name} `}on ${server} have gone apart`;
    }
    for (let id = x.id; git(['cat-file', '-t', id]).trim() === 'tag';) { // the message of a tag goes out too, and it can name another tag
      if (!there.includes(id)) tags.push([x.from, id]);
      id = /^object (\w+)/.exec(git(['cat-file', 'tag', id]))[1];
    }
  }
  const more = refs.flatMap((x) => x.lost ?? []).length, stops = refs.map((x) => x.stops).filter(Boolean).join('; ');
  if (!refs.some((x) => x.goes)) return { none: `nothing goes out: ${server} has all of it already${more ? `, and ${plural(more, 'commit')} more` : ''}`, refs, server, has };
  say('goes to', server, refs.map((x) => `${uniq([x.from, short(x.id)]).join(' ')}: ${x.goes ?? 'already there'}`));
  return { commits: lacking(uniq(refs.map((x) => x.tip)), there), tags, refs, server, has, stop: stops && `no push yet: ${stops}` };
}
// The branches and tags of a server now, name -> id, and as `main` its default branch, when it names one. Gets the commits of its branches
export function standing(at, name) {
  const all = asked(at, name, ['--symref'], ['HEAD', 'refs/heads/*', 'refs/tags/*']); // a link to a branch has two lines: `ref: <that branch>`, then its id
  const has = new Map(all.filter(([ref]) => /^refs\/(heads|tags)\/[^:]*$/.test(ref))); // with a colon it is no name: `git fetch` would read it as "take this and store it there"
  has.main = all.find(([ref, id]) => ref === 'HEAD' && id.startsWith('ref: '))?.[1].slice(5) ?? '';
  const heads = [...has].filter(([ref]) => ref.startsWith('refs/heads/')), ids = lined(heads.map(([, id]) => id));
  const absent = rows(git(['cat-file', '--batch-check'], { input: ids })).filter((l) => l.endsWith(' missing')).map((l) => l.split(' ')[0]);
  for (const some of groups(heads.filter(([, id]) => absent.includes(id)).map(([ref]) => ref))) fetch(at, name, some); // what others pushed
  return has;
}
function exactly(address) { // git changes an address by the insteadOf settings each time: a name that stands for the changed one is changed into it, once
  if (!run(['config', '--get-regexp', '^url\\..*insteadof$']).ok) return address;
  OFF.push(`url.${address}.insteadOf=exactly://`); return 'exactly://';
}
const noBranch = () => (busy ? cannot(`${busy} is not finished: end it (git ${busy.replace(/^a (git )?/, '')} --continue) or give it up (--abort) first`)
  : wrong('HEAD is on no branch: make one for it (git switch -c <name>), or name the branch that you mean'));
function target(name) { // a branch or tag, and where it goes: `feat`, `HEAD`, `v1`, or `feat:another-name-there`; or a commit by its full id, with the full name there
  const [src, dst] = name.split(':');
  if (/^[0-9a-f]{40}([0-9a-f]{24})?$/.test(src)) { // the branch or tag of that name here speaks for it when it stands on it, else ref is ''
    if (!dst?.startsWith('refs/')) wrong(`${src} needs the full name that it goes to, such as ${src}:refs/heads/feat`);
    const tip = peel(src) || wrong(`${src} is the id of no commit in this clone`), own = run(['show-ref', '--verify', '--hash', dst]).out.trim() === src;
    return { byId: true, ref: own ? dst : '', from: own ? dst.replace(/^refs\/\w+\//, '') : short(src), id: src, tip, to: dst };
  }
  const full = src === 'HEAD' ? run(['symbolic-ref', '-q', 'HEAD']).out.trim() || noBranch() : src;
  const refs = (full.startsWith('refs/') ? [full] : [`refs/heads/${full}`, `refs/tags/${full}`]).filter((r) => run(['show-ref', '--verify', '--quiet', r]).ok);
  if (refs.length !== 1) wrong(refs.length ? `${src} can mean ${refs.join(' or ')}: give the full name` : `there is no branch or tag ${src} here${/^[0-9a-f]{7,64}$/.test(src) ? ' (a commit goes by its full id)' : ''}`);
  const id = git(['rev-parse', '--verify', refs[0]]).trim(), tip = peel(id) || cannot(`${src} is a tag of a file or folder: only commits are read here`);
  const [kind] = /^refs\/(heads|tags)\//.exec(refs[0]); // a tag goes to a tag
  return { ref: refs[0], plain: !dst, from: refs[0].slice(kind.length), id, tip, to: !dst ? refs[0] : dst.startsWith('refs/') ? dst : `${kind}${dst}` };
}
export function lacking(from, not) { // the commits that `from` has and `not` lacks; ids that this clone does not know take nothing away
  const input = lined([...from, ...not.map((id) => `^${id}`)]);
  return whole(() => rows(git(['rev-list', '--reverse', '--topo-order', '--ignore-missing', '--stdin'], { input })));
}
export function pushedTo(server, other) { // the branch checked out here -> { home: where it is pushed, name: its name there, there: its commit there }
  const branch = run(['symbolic-ref', '-q', 'HEAD']).out.trim();
  const [to, ref] = branch ? git(['for-each-ref', '--format=%(push:remotename) %(push:remoteref)', branch]).split(/[ \n]/) : []; // the first can be empty
  const home = other ? known(other) : remotes().includes(to) ? to : server, name = ref || branch;
  return { home, name, there: branch && refsOf(home, home, [name]).has(name) ? live(home, name, ['*']) : '' };
}
// One form that a POSIX shell and PowerShell read alike, or '': a branch can be named x$(command), and PowerShell takes typographic quotes for quotes and loses a "
export const typed = (x) => (/^[\w./:+-][\w./:+=@-]*$/.test(x) ? x : !/["'\u2018-\u201b]/.test(x) ? `'${x}'` : /["\u201c-\u201e$`\\!]/.test(x) ? '' : `"${x}"`);
export const shell = (...parts) => { // a text with commands in it: each list holds the words of one
  const words = parts.filter(Array.isArray).flat(), odd = words.find((x) => !typed(x)); if (words.some((x) => [...shut].some((v) => x.includes(v)))) return 'no command, because a name in it holds what looks like a key: it needs another name first';
  return odd === undefined ? parts.map((p) => (Array.isArray(p) ? p.map(typed).join(' ') : p)).join('')
    : `no command, because ${odd} holds signs that shells read in different ways: it needs another name first`;
};
export function ours(name) { // one of these programs, as a command from here names it: with its folder -> '' when it is not here: each skill has only what it needs
  const file = join(dirname(fileURLToPath(import.meta.url)), name); if (!existsSync(file)) return '';
  const near = relative(process.cwd(), file), path = (near.startsWith('..') || isAbsolute(near) ? file : near).split('\\').join('/');
  return path.startsWith('-') ? `./${path}` : path; // shell() tells when no shell takes it as it stands
}
export const howMuch = (commits, files, tags) => `${plural(commits.length, 'commit')} (${plural(files, 'file')})${
  tags.length ? ` and ${plural(tags.length, 'tag message')}` : ''}`;
// ---- The answer: a first line with the result, then one fact on each line, `label: subject (note, note)`
export const WORDS = { A: 'new', '?': 'new', C: 'new', D: 'deleted', M: 'changed', T: 'changed', R: 'renamed', U: 'in conflict' };
export const facts = []; const MAX = 100;
export const say = (label, subject, notes = [], file = '') => { facts.push({ label, subject, notes: notes.filter(Boolean), file }); };
function shorten() { // a long list: files of one kind by folder, as deep as it fits; if that is not enough, the first lines of each kind
  let list = facts;
  for (let depth = 9; list.length > MAX && depth; depth--) {
    const by = new Map(), folder = (f) => { const p = f.file.split('/'); return p.length > depth ? `${p.slice(0, depth).join('/')}/` : ''; };
    facts.forEach((f, i) => { const k = folder(f) ? [f.label, f.notes[0], folder(f)].join('\0') : i; if (by.has(k)) by.get(k).push(f); else by.set(k, [f]); });
    list = [...by.values()].map((l) => (l.length > 1 ? { ...l[0], subject: folder(l[0]), notes: [`${l.length} files`, ...l[0].notes.slice(0, 1)] } : l[0]));
  }
  const each = Math.max(5, Math.floor(MAX / new Set(list.map((f) => f.label)).size)), seen = {};
  if (list.length > MAX) list = list.filter((f) => (seen[f.label] = (seen[f.label] ?? 0) + 1) <= each);
  return list === facts ? facts : [{ label: 'shortened', subject: `${facts.length} lines to ${list.length}: --all shows each`, notes: [] }, ...list];
}
// No name starts a line, turns the text around or hides a part of itself.
export const SIGNS = /[\p{Cc}\xad\u180e\u200b\u2028-\u202e\u2060-\u2069\ufeff\u{e0000}-\u{e007f}]/gu;
export const visible = (s) => s.replace(SIGNS, (c) => `\\u{${c.codePointAt(0).toString(16)}}`);
export const line = (label, subject, notes) => `${label && `${label}: `}${subject}${notes.some(Boolean) ? ` (${notes.filter(Boolean).join(', ')})` : ''}`;
function takeIndex(name) { // in a hook of `git commit -a` this names what the commit will hold; the index of another repository is none of ours
  const index = name && resolve(root, name); if (!index || !isFile(index)) return;
  if (realpathSync.native(dirname(index)) === realpathSync.native(gitDir())) env.GIT_INDEX_FILE = index;
}
const gitDir = (at) => git(['rev-parse', '--absolute-git-dir'], { at }).replace(/\r?\n$/, ''); // of this folder, or of another one of this repository
function unfinished(dir = gitDir()) {
  const marks = { 'rebase-merge': 'a rebase', 'rebase-apply/applying': 'a git am', 'rebase-apply': 'a rebase', MERGE_HEAD: 'a merge',
    CHERRY_PICK_HEAD: 'a cherry-pick', REVERT_HEAD: 'a revert' };
  return marks[Object.keys(marks).find((f) => existsSync(join(dir, f)))] ?? '';
}
const UNREAD = ', and what stands there could not be read';
// The other folder of this repository (git worktree) that has this branch checked out, or in a rebase: then git shows that folder on no branch
// -> { at, gone: it is not found here, why: what a merge there would mix with }, or undefined
export function openIn(ref) {
  const all = run(['worktree', 'list', '--porcelain']).out.split('\n\n').map((b) => [/^worktree (.*)/.exec(b)?.[1], /^branch (.*)$/m.exec(b)?.[1]]);
  const moves = (dir) => ['rebase-merge', 'rebase-apply'].map((d) => join(dir, d, 'head-name')).some((f) => isFile(f) && readFileSync(f, 'utf8').trim() === ref);
  const found = all.filter(([at, on]) => at && at !== root && (!on || on === ref)).map(([at, on]) => {
    if (!existsSync(at)) return on && { at, gone: true };
    let dir; try { dir = gitDir(at); } catch { return on && { at, why: UNREAD }; }
    if (!on && !moves(dir)) return undefined;
    // a folder that lost its own .git would be taken for the project around it
    const has = !on || run(['symbolic-ref', '-q', 'HEAD'], { at }).out.trim() === ref, what = unfinished(dir);
    const files = run(['status', '--porcelain', '--untracked-files=normal', '--ignore-submodules=none'], { at });
    return { at, why: !has || !files.ok ? UNREAD : what ? `, where ${what} is not finished` : files.out ? ' with changes that are not committed' : '' };
  }).filter(Boolean);
  return found.find((x) => x.why) ?? found[0];
}
export function start(help, options, answer) { // runs one question; `answer` gives the first line, an exit code and a patch
  let first, code = 0, patch = '', o = {}; const old = parseInt(process.versions.node, 10) < 24; // such a Node cannot build the patterns that `mask` needs
  process.stdout.on('error', () => process.exit()); // nobody reads on, as with `| head`
  try {
    if (/^(-h|(--)?help)$/.test(process.argv.slice(2).join(' '))) { process.stdout.write(`${help}\n`); return; }
    if (old) cannot(`this needs Node.js 24 or later, and this is Node ${process.versions.node}`);
    const types = Object.fromEntries(['all', ...options].map((k) => [k.replace('=', ''), { type: k.endsWith('=') ? 'string' : 'boolean' }]));
    try { o = util.parseArgs({ options: types, allowPositionals: true }); } catch (e) { wrong(e.message.split(/\.\s/)[0]); }
    // Started where .git is: in a folder of the project that is laid out as a repository, a git before 2.38 would take the settings that lie there.
    root = project(process.cwd()) || cannot('this folder is in no git repository'); root = git(['rev-parse', '--show-toplevel']).replace(/\r?\n$/, '');
    takeIndex(process.env.GIT_INDEX_FILE);
    const branch = run(['symbolic-ref', '-q', '--short', 'HEAD']); busy = unfinished();
    say('repository', basename(root), [branch.ok ? `branch ${branch.out.trim()}` : 'on no branch', busy && `${busy} is not finished`]);
    [first, code = 0, patch = ''] = [answer(o.values, o.positionals)].flat();
  } catch (e) {
    const why = e instanceof Stop ? e.message : `this script failed (${e.name}, ${/\w+\.mjs:\d+/.exec(e.stack)?.[0]})`;
    code = e.code === 2 ? 2 : 3; first = `${code === 2 ? 'WRONG USE' : 'NOT CHECKED'}: ${why}`;
  }
  const lines = [first, ...(code === 2 ? [] : (o.values?.all ? facts : shorten()).map((f) => line(f.label, f.subject, f.notes)))].map(visible);
  const end = patch || (o.values?.patch && code < 2) ? `${patch}end of patch\n` : ''; // also when no file can be shown
  process.stdout.write([...shut].sort((a, b) => b.length - a.length).reduce((t, v) => t.replaceAll(v, '[hidden: value in a name]'), `${old ? first : mask(uniq(lines).join('\n'), false, true)}\n${code === 2 ? `${help}\n` : ''}${end}`));
  process.exitCode = code;
}
