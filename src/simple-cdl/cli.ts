import { parseArgs } from 'node:util';
import { readFileSync } from 'node:fs';
import { compile } from './index.ts';

try {
  const {values,positionals} = parseArgs({
    allowPositionals:true,
    options:{
      csnOnly:{type:'boolean'}, sqlOnly:{type:'boolean'}, tsOnly:{type:'boolean'},
      typeboxOnly:{type:'boolean'}, flowOnly:{type:'boolean'},
      'sap-compatible':{type:'boolean'}, stdout:{type:'boolean'},
      help:{type:'boolean',short:'h'}, version:{type:'boolean',short:'v'}
    }
  });
  if (values.help) console.log('Usage: simplecdl <file-or-folder> [--csnOnly | --sqlOnly | --tsOnly | --typeboxOnly | --flowOnly] [--sap-compatible] [--stdout] [--help] [--version]');
  else if (values.version) console.log(JSON.parse(readFileSync(new URL('../../package.json',import.meta.url),'utf8')).version);
  else {
    if (positionals.length !== 1) throw new Error('Expected one file or folder path. Use --help for usage.');
    const result = compile(positionals[0],{
      output:values.stdout?'memory':'disk',
      csnOnly:values.csnOnly, sqlOnly:values.sqlOnly, tsOnly:values.tsOnly,
      typeboxOnly:values.typeboxOnly, flowOnly:values.flowOnly,
      sql:{sapCompatibility:values['sap-compatible']}
    });
    if (values.stdout) console.log(JSON.stringify(result,null,2));
  }
} catch (error) {
  console.error(error instanceof Error ? error.name + ': ' + error.message : String(error));
  process.exitCode = 1;
}
