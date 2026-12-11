
const ts=require('typescript'),fs=require('fs'),path=require('path');
const files=process.argv.slice(1); let bad=0;
for(const f of files){const s=fs.readFileSync(f,'utf8');const out=ts.transpileModule(s,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext},reportDiagnostics:true});const ds=out.diagnostics||[];if(ds.length){bad++;console.log('\n'+f);for(const d of ds)console.log(ts.flattenDiagnosticMessageText(d.messageText,' '));}}
console.log('Checked',files.length,'JSX files. Syntax errors:',bad);process.exit(bad?1:0);
