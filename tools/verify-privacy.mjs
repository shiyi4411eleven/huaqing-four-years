import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'release', 'android', 'ios']);
const TEXT_EXTS = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.md', '.html', '.css', '.yml', '.yaml', '.py', '.txt', '.webmanifest',
]);

// 严禁出现在开源仓库中的敏感/隐私/平台专有标识
const FORBIDDEN_PATTERNS = [
  { name: 'Douyin domain/brand', re: /douyin|douyinvod|douyinpic|bytegecko|bytedance/i },
  { name: 'Internal platform project/conv ID', re: /card_7716\w*|conv_ec70\w*/i },
  { name: 'Proprietary SDK import', re: /@open-dy|@tarojs|vibecoding-sdk|weapp-tailwindcss/i },
  { name: 'Local VM absolute path', re: /\/home\/antigravity|\.gemini\/jetski/i },
  { name: 'Google Drive ID/link', re: /drive\.google\.com|1YTnYPBM|1lkwPSia/i },
  { name: 'External CDN image/audio URL in assets', re: /https?:\/\/lf-aihub/i },
];

const violations = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else {
      const ext = path.extname(entry.name).toLowerCase();
      if (!TEXT_EXTS.has(ext) && entry.name !== 'LICENSE') continue;
      // 跳过检测脚本自身中的正则字面量
      const rel = path.relative(ROOT, full);
      if (rel === 'tools/verify-privacy.mjs') continue;
      const content = fs.readFileSync(full, 'utf8');
      const lines = content.split(/\r?\n/);
      lines.forEach((line, idx) => {
        for (const rule of FORBIDDEN_PATTERNS) {
          if (rule.re.test(line)) {
            violations.push(`${rel}:${idx + 1} [${rule.name}] -> ${line.trim().slice(0, 120)}`);
          }
        }
      });
    }
  }
}

walk(ROOT);

if (violations.length > 0) {
  console.error(`PRIVACY/PLATFORM LEAK CHECK FAILED (${violations.length} hit(s)):`);
  for (const v of violations.slice(0, 30)) console.error('  -', v);
  process.exit(1);
}

console.log('PRIVACY & CLEAN-OSS AUDIT PASSED: 0 leaks across all repository text files.');
