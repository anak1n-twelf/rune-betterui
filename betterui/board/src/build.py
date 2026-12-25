# Puts letters, icons and engine into one page: python build.py writes ../page.js
import base64,json,os
S=os.path.dirname(os.path.abspath(__file__)); rd=lambda p:open(S+'/'+p,encoding='utf-8').read()
font=base64.b64encode(open(S+'/hand.woff2','rb').read()).decode()
h=rd('board.html').replace('__FONT__','data:font/woff2;base64,'+font).replace('__ENGINE__',rd('engine.js')).replace('__STOCK__',rd('stock.json').replace('</','<\\/'))
open(S+'/../page.js','w',encoding='utf-8',newline='\n').write('module.exports='+json.dumps(h,ensure_ascii=False)+';\n'); print(len(h)//1024,'KB')
