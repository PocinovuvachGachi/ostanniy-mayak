require('../harness.js')(`(()=>{
let fails=0;
function check(ok,label){if(!ok){console.log('FAIL',label);fails++}}
for(const [target,price] of [[4,1],[7,1],[10,1],[11,2],[15,2],[16,3],[20,3],[21,4],[26,5],[51,10]])check(attrPrice(target)===price,'ціна '+target);
s=fresh();s.h.pts=2;s.h.a.str=10;
act('attr','str');check(s.h.pts===2&&s.h.a.str===10,'сюжетне відкриття');
s.nv.grow=1;s.h.pts=1;act('attr','str');check(s.h.pts===1&&s.h.a.str===10,'недостатня оплата');
s.h.pts=2;act('attr','str');check(s.h.pts===0&&s.h.a.str===11,'атомарна купівля');
check(meleeAccuracy()===88&&rangedAccuracy()===84&&critCh()===11,'стартова точність');
s.h.a.dex=10;check(meleeAccuracy()===88&&rangedAccuracy()===84&&naturalDodge()===18,'роль спритності');
s.h.a.per=7;check(meleeAccuracy()===103&&rangedAccuracy()===109&&critCh()===21,'внесок сприйняття');
s=fresh();s.f.zinovii=1;s.f.looked=1;s.tab='home';s.nv.grow=1;act('bg','carpenter');s.dlg=[];
s.h.rethinkSigns=1;s.h.pts=1;act('attr','con');s.h.fp=0;s.h.ft.swift=1;s.h.k.craft++;
let hp=s.h.hp=3;rethink('preview');act('dlgok');check(s.h.rethinkSigns===1,'скасування');
rethink('preview');rethink('confirm');rethink('confirm');
check(s.h.rethinkSigns===0&&s.h.pts===1&&s.h.fp===2&&s.h.sp===1,'повернення очок один раз');
check(s.h.a.con===3&&s.h.k.craft===1&&s.h.bg==='carpenter','походження');
act('attr','con');check(s.h.hp===hp,'повторна купівля CON без лікування');
s.h.rethinkSigns=3;
rethink('preview');rethink('attr/str');
check(s.h.a.str===3&&s.h.rethinkSigns===3,'чернетка не змінює героя');
rethink('undo');rethink('attr/dex');rethink('confirm');
check(s.h.a.dex===3&&s.h.hp===hp&&s.h.retrainedCon===1,'замість витривалості обрано спритність');
rethink('preview');rethink('attr/con');rethink('confirm');
check(s.h.a.con===4&&s.h.hp===hp&&!s.h.retrainedCon,'повторне вкладення в чернетці без лікування');
rethink('preview');rethink('attr/con');rethink('confirm');
check(s.h.hp===hp&&!s.h.retrainedCon,'повторний цикл не накопичує компенсацію');
console.log('fails',fails)
})()`);
