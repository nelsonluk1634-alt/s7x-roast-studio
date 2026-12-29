const fs=require('fs'),assert=require('assert').strict
const model=fs.readFileSync('model.js','utf8')+fs.readFileSync('chart.js','utf8')
eval(model+'\n'+fs.readFileSync('spec.js','utf8'))
