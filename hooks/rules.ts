// Each rule names what it stops; `check*` returns the first rule that matches.
export type Rule = { id: string; why: string; test: RegExp }

const ENV_FILE = String.raw`\.env(\.(local|dev|development|prod|production|staging))?`

export const BASH_RULES: Rule[] = [
  {
    id: 'rm-root-or-home',
    why: 'recursive delete of the filesystem root or the home folder',
    test: /\brm\s+(-[a-zA-Z-]+\s+)*-[a-zA-Z]*[rR][a-zA-Z]*\s+(-[a-zA-Z-]+\s+)*(--\s+)?("|')?(\/\*?|~\/?\*?|\$HOME\/?\*?)("|')?(\s|;|&|\||$)/,
  },
  {
    id: 'pipe-to-shell',
    why: 'downloading a script and piping it straight into a shell',
    test: /\b(curl|wget)\b[^\n]*\|\s*(sudo\s+)?(env\s+)?(ba|z|da|k)?sh\b/,
  },
  {
    id: 'force-push',
    why: 'force-push rewrites shared history (use --force-with-lease)',
    test: /\bgit\s+push\b[^\n;&|]*(\s--force(?![-\w])|\s-[a-zA-Z]*f[a-zA-Z]*\b|\s\+\S+)/,
  },
  {
    id: 'disk-wipe',
    why: 'formatting or writing raw bytes to a disk device',
    test: /\b(mkfs(\.\w+)?\s|dd\b[^\n]*\bof=\/dev\/(sd|nvme|hd|vd|disk|mmcblk))/,
  },
  {
    id: 'fork-bomb',
    why: 'a fork bomb',
    test: /:\s*\(\s*\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;\s*:/,
  },
  {
    id: 'chmod-777-root',
    why: 'recursive world-writable permissions on the root or home folder',
    test: /\bchmod\s+-R\s+0?777\s+(\/|~|\$HOME)(\s|$)/,
  },
  {
    id: 'read-secret',
    why: 'printing or copying a private key, cloud credentials or an .env file',
    test: new RegExp(
      String.raw`\b(cat|less|more|head|tail|base64|xxd|strings|cp|scp|rsync)\b[^\n;&|]*` +
        String.raw`(\.ssh/id_(rsa|ed25519|ecdsa|dsa)(\s|$|["'])|\.aws/credentials|\.netrc|(^|[\s/"'])` +
        ENV_FILE + String.raw`(\s|$|["']))`,
    ),
  },
  {
    id: 'upload-file',
    why: 'uploading a local file to a remote host',
    test: /\bcurl\b[^\n]*(\s(-T|--upload-file)\s|\s(-d|--data|--data-binary|--data-raw)\s*@|\s(-F|--form)\s+\S+=@)/,
  },
]

export const SECRET_PATH: Rule[] = [
  { id: 'ssh-private-key', why: 'an SSH private key', test: /(^|\/)\.ssh\/id_(rsa|ed25519|ecdsa|dsa)$/ },
  { id: 'cloud-credentials', why: 'cloud credentials', test: /(^|\/)(\.aws\/credentials|\.config\/gcloud\/.*credentials.*\.json|\.netrc)$/ },
  { id: 'env-file', why: 'an environment file holding secrets', test: new RegExp(String.raw`(^|/)` + ENV_FILE + '$') },
  { id: 'key-file', why: 'a private key or certificate bundle', test: /\.(pem|key|p12|pfx)$/ },
]

export const checkBash = (command: string): Rule | undefined =>
  BASH_RULES.find(rule => rule.test.test(command))

export const checkPath = (path: string): Rule | undefined =>
  SECRET_PATH.find(rule => rule.test.test(path))
