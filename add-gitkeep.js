const fs = require('fs');
const path = require('path');

// ================= 配置区 =================

// 默认忽略的目录
const DEFAULT_IGNORE_DIRS = new Set([
    'node_modules',
    '.git',
    'dist',
    'build',
]);

// ================= 工具函数 =================

/**
 * 判断目录是否存在“真实文件”
 * 忽略 .gitkeep
 */
function hasRealFiles(dir, ignoreDirs) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);

        if (entry.isFile()) {
            if (entry.name !== '.gitkeep') {
                return true;
            }
        } else if (entry.isDirectory()) {
            if (ignoreDirs.has(entry.name)) continue;

            if (hasRealFiles(fullPath, ignoreDirs)) {
                return true;
            }
        }
    }

    return false;
}

/**
 * 递归处理目录
 * 返回值：当前目录是否“完全空”（逻辑意义上）
 */
function processDirectory(dir, ignoreDirs) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    let hasNonEmptyChild = false;

    for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        if (ignoreDirs.has(entry.name)) continue;

        const childDir = path.join(dir, entry.name);
        const childHasFiles = processDirectory(childDir, ignoreDirs);

        if (childHasFiles) {
            hasNonEmptyChild = true;
        }
    }

    const selfHasFiles = hasRealFiles(dir, ignoreDirs);

    // 当前目录 & 子目录都没有真实文件
    const isEmpty = !selfHasFiles && !hasNonEmptyChild;

    // 只在最深层空目录创建
    if (isEmpty) {
        const gitkeepPath = path.join(dir, '.gitkeep');

        if (!fs.existsSync(gitkeepPath)) {
            fs.writeFileSync(gitkeepPath, '');
            console.log(`✔ created: ${gitkeepPath}`);
        }
    }

    // 向上层返回：我是否包含文件
    return selfHasFiles || hasNonEmptyChild;
}

// ================= CLI 入口 =================

function parseArgs() {
    const args = process.argv.slice(2);
    const options = {
        targetDir: null,
        ignoreDirs: new Set(DEFAULT_IGNORE_DIRS),
    };

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--ignore' && args[i + 1]) {
            args[i + 1]
                .split(',')
                .map(s => s.trim())
                .forEach(d => options.ignoreDirs.add(d));
            i++;
        } else {
            options.targetDir = args[i];
        }
    }

    return options;
}

const { targetDir, ignoreDirs } = parseArgs();

if (!targetDir) {
    console.error(`
❌ 请指定目录

用法：
  node add-gitkeep.js <dir> [--ignore a,b,c]

示例：
  node add-gitkeep.js ./src
  node add-gitkeep.js ./repo --ignore .next,coverage
`);
    process.exit(1);
}

processDirectory(path.resolve(targetDir), ignoreDirs);
