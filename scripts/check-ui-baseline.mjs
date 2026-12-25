import { existsSync, readFileSync, readdirSync } from 'node:fs';
import ts from 'typescript';

const baseline = JSON.parse(readFileSync('docs/game-ui-baseline.json', 'utf8'));
const issues = [];
const catalogSource = ts.createSourceFile('gameCatalog.ts', readFileSync('src/features/home/model/gameCatalog.ts', 'utf8'), ts.ScriptTarget.Latest, true);
const catalog = [];
function collectCatalog(node) {
  if (ts.isVariableDeclaration(node) && node.name.getText(catalogSource) === 'gameCatalog' && node.initializer) {
    function visit(value) {
      if (ts.isPropertyAssignment(value) && value.name.getText(catalogSource) === 'key' && ts.isStringLiteral(value.initializer)) catalog.push(value.initializer.text);
      ts.forEachChild(value, visit);
    }
    visit(node.initializer);
  }
  ts.forEachChild(node, collectCatalog);
}
collectCatalog(catalogSource);
for (const game of catalog) {
  if (![...baseline.games, ...baseline.legacyGames].includes(game)) issues.push(`新游戏 ${game} 必须登记 UI 基线与页面场景。`);
}
for (const game of baseline.games) {
  if (!catalog.includes(game)) issues.push(`基线游戏 ${game} 不在游戏平台目录中。`);
  if (game !== 'acquire' && !baseline.gameplaySelectors[game]) issues.push(`基线游戏 ${game} 缺少对局场景定位，必须绑定实际页面。`);
}
function scan(path) {
  for (const item of readdirSync(path, { withFileTypes: true })) {
    const file = path + '/' + item.name;
    if (item.isDirectory()) scan(file);
    else if (file.endsWith('.tsx') && !file.endsWith('.test.tsx')) {
      const text = readFileSync(file, 'utf8');
      const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      let nativeCount = 0;
      let firstLine = 0;
      function visit(node) {
        if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && node.tagName.getText(source) === 'select') {
          const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
          nativeCount++;
          firstLine ||= line;
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
      if (nativeCount > (baseline.nativeSelectExceptions?.[file] ?? 0)) issues.push(`${file}:${firstLine} 新增原生 select；请使用 GameSelect。`);
    }
  }
}
for (const game of catalog) scan('src/features/' + game);
for (const file of baseline.regressionSpecs) if (!existsSync(file)) issues.push(`缺少基线检查：${file}`);
if (issues.length) { console.error(issues.join('\n')); process.exitCode = 1; }
else console.log(`UI 基线静态检查通过：${catalog.length} 款游戏目录，${baseline.games.length} 款完整页面矩阵；新增游戏登记、select 与检查文件均符合约定。`);
