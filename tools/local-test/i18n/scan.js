// Lists visible text in the customer app that is not wrapped in tr(), and every tr() key.
const ts = require('/path/to/repo/node_modules/typescript');
const fs = require('fs');
const root = '/path/to/repo/apps/web-app/src/';
const files = ['App','account','area','customer','home','install','plan','portal','signin','storefront','ui']
  .map((n) => `baseline/${n}.tsx`).concat(['components/LiveRiderTrackingMap.tsx', 'lib/i18n.ts', 'lib/rounds.ts']);
const keys = new Set();
const loose = [];
const ATTRS = new Set(['placeholder', 'aria-label', 'title', 'alt', 'label', 'eyebrow', 'subtitle', 'text', 'action', 'detail', 'heading', 'caption', 'hint', 'note']);
const wordy = (s) => /[A-Za-zऀ-ॿ]{2,}/.test(s);
for (const f of files) {
  const src = fs.readFileSync(root + f, 'utf8');
  const sf = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const line = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const inTr = (n) => {
    for (let p = n.parent; p; p = p.parent) {
      if (ts.isCallExpression(p) && /^(tr|statusText)$/.test(p.expression.getText(sf))) return true;
      if (ts.isJsxElement(p) || ts.isJsxAttribute(p) || ts.isBlock(p)) return false;
    }
    return false;
  };
  const collect = (arg) => {
    if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) keys.add(arg.text);
    else if (ts.isConditionalExpression(arg)) { collect(arg.whenTrue); collect(arg.whenFalse); }
    else if (ts.isParenthesizedExpression(arg)) collect(arg.expression);
    else if (ts.isBinaryExpression(arg)) { collect(arg.left); collect(arg.right); }
  };
  const visit = (n) => {
    if (ts.isCallExpression(n) && n.expression.getText(sf) === 'tr' && n.arguments[0]) collect(n.arguments[0]);
    if (ts.isJsxText(n)) {
      const t = n.text.replace(/\s+/g, ' ').trim();
      if (wordy(t)) loose.push(`${f}:${line(n)}\tTEXT\t${t}`);
    }
    if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n))) {
      const t = ts.isTemplateExpression(n) ? n.getText(sf) : n.text;
      const p = n.parent;
      let where = null;
      if (ts.isJsxAttribute(p) && ATTRS.has(p.name.getText(sf))) where = 'ATTR ' + p.name.getText(sf);
      else if (ts.isConditionalExpression(p) && p.condition !== n) where = 'COND';
      else if (ts.isBinaryExpression(p) && ['||', '??'].includes(p.operatorToken.getText(sf))) where = 'OR';
      else if (ts.isCallExpression(p) && /^(set(Error|Notice|Note|Message|Done|Status|Toast)|alert|confirm|window\.confirm|window\.alert|notify|toast|setActionSuccessMsg)$/.test(p.expression.getText(sf))) where = 'CALL ' + p.expression.getText(sf);
      else if (ts.isPropertyAssignment(p) && ['title','label','text','message','name','note','sub','heading','description','subtitle','badge','hint','reason'].includes(p.name.getText(sf))) where = 'PROP ' + p.name.getText(sf);
      else if (ts.isJsxExpression(p)) where = 'JSXEXPR';
      else if (ts.isArrayLiteralExpression(p)) where = 'ARRAY';
      else if (ts.isTemplateSpan(p)) where = null;
      if (where && wordy(t) && /[ ऀ-ॿ]|^[A-Z][a-z]/.test(t) && !/^[\w-]+(\/[\w-]+)+/.test(t) && !/(^|\s)(flex|grid|text-|bg-|border|rounded|px-|py-|w-|h-|gap-|gd-)/.test(t) && !inTr(n)) {
        loose.push(`${f}:${line(n)}\t${where}\t${t.slice(0, 160)}`);
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
}
fs.writeFileSync(__dirname + '/keys.json', JSON.stringify([...keys], null, 1));
fs.writeFileSync(__dirname + '/loose.txt', loose.join('\n'));
console.log('keys', keys.size, 'loose', loose.length);
const by = {}; loose.forEach((l) => { const f = l.split(':')[0]; by[f] = (by[f] || 0) + 1; }); console.log(by);
